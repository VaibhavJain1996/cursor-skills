import { loadTypescript } from './load-typescript.mjs';

const ts = loadTypescript();

const EXPECT_RE = /\bexpect(?:\.soft|\.poll)?\s*\(/;
const UAT_TAG_RE = /\/\/\s*\[UAT-(\d+)\]/;
const FIXME_RE =
  /^test\.fixme\(\s*true\s*,\s*(['"`])APP BUG \[UAT-\d+\] \[ADO #(?:\d+|PENDING)\] \[SINCE \d{4}-\d{2}-\d{2}\]: .+\1\s*\)\s*;?\s*$/;

function lineOf(sourceFile, pos) {
  return sourceFile.getLineAndCharacterOfPosition(pos).line;
}

function statementLines(sourceFile, node) {
  const start = lineOf(sourceFile, node.getStart(sourceFile));
  const end = lineOf(sourceFile, Math.max(node.getStart(sourceFile), node.getEnd() - 1));
  return { start, end };
}

function tagOnStatement(sourceText, sourceFile, node) {
  const lines = sourceText.split(/\r?\n/);
  const { start, end } = statementLines(sourceFile, node);
  for (let i = start; i <= end; i += 1) {
    const match = lines[i]?.match(UAT_TAG_RE);
    if (match) return `UAT-${match[1]}`;
  }
  // Trailing comment may sit on the same line after getEnd().
  const endLine = lines[end] ?? '';
  const trailing = endLine.match(UAT_TAG_RE);
  return trailing ? `UAT-${trailing[1]}` : null;
}

function normalize(text) {
  return String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

function unwrap(expr) {
  let current = expr;
  while (current && (ts.isParenthesizedExpression(current) || ts.isAwaitExpression(current))) {
    current = current.expression;
  }
  return current;
}

function isExpectCall(node) {
  if (!ts.isCallExpression(node)) return false;
  const expr = node.expression;
  if (ts.isIdentifier(expr) && expr.text === 'expect') return true;
  if (ts.isPropertyAccessExpression(expr) && ts.isIdentifier(expr.expression) && expr.expression.text === 'expect') {
    return expr.name.text === 'soft' || expr.name.text === 'poll';
  }
  return false;
}

function findExpectCall(node) {
  let found = null;
  function visit(current) {
    if (found) return;
    if (isExpectCall(current)) {
      found = current;
      return;
    }
    ts.forEachChild(current, visit);
  }
  visit(node);
  return found;
}

function matcherChainFromExpect(expectCall) {
  const matchers = [];
  let current = expectCall.parent;
  while (current) {
    if (ts.isPropertyAccessExpression(current) && current.expression === (matchers.length ? matchers[matchers.length - 1].call : expectCall)) {
      const call = current.parent;
      if (ts.isCallExpression(call) && call.expression === current) {
        matchers.push({ name: current.name.text, call, args: call.arguments });
        current = call.parent;
        continue;
      }
    }
    if (ts.isPropertyAccessExpression(current) && matchers.length && current.expression === matchers[matchers.length - 1].call) {
      const call = current.parent;
      if (ts.isCallExpression(call) && call.expression === current) {
        matchers.push({ name: current.name.text, call, args: call.arguments });
        current = call.parent;
        continue;
      }
    }
    break;
  }
  return matchers;
}

function collectIdentifiers(node, out = new Set()) {
  if (!node) return out;
  if (ts.isIdentifier(node)) out.add(node.text);
  ts.forEachChild(node, (child) => collectIdentifiers(child, out));
  return out;
}

function collectVariableInitializers(sourceFile) {
  const map = new Map();
  function visit(node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      map.set(node.name.text, normalize(node.initializer.getText(sourceFile)));
    }
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);
  return map;
}

function isTautologicalTarget(targetText) {
  const text = normalize(targetText);
  if (text === 'true' || text === 'false' || text === '1' || text === '0') return true;
  if (/^page\.locator\(\s*['"]body['"]\s*\)$/.test(text)) return true;
  if (/^page\.locator\(\s*['"]html['"]\s*\)$/.test(text)) return true;
  return false;
}

function controlDepth(node) {
  let tryDepth = 0;
  let ifDepth = 0;
  let current = node.parent;
  while (current) {
    if (ts.isTryStatement(current) || ts.isCatchClause(current)) tryDepth += 1;
    if (ts.isIfStatement(current)) ifDepth += 1;
    current = current.parent;
  }
  return { tryDepth, ifDepth };
}

function collectBypasses(sourceFile) {
  const findings = [];
  function visit(node) {
    if (ts.isCallExpression(node)) {
      const text = node.getText(sourceFile);
      if (/^test\.skip\s*\(/.test(text) || (ts.isPropertyAccessExpression(node.expression) && ts.isIdentifier(node.expression.expression) && node.expression.expression.text === 'test' && node.expression.name.text === 'skip')) {
        findings.push('test.skip');
      }
      if (ts.isPropertyAccessExpression(node.expression) && ts.isIdentifier(node.expression.expression) && node.expression.expression.text === 'test' && node.expression.name.text === 'fixme') {
        const stmt = node.parent && ts.isExpressionStatement(node.parent) ? node.parent.getText(sourceFile).trim() : text;
        if (!FIXME_RE.test(stmt.replace(/\s+/g, ' ').replace(/ ;/, ';')) && !FIXME_RE.test(stmt)) {
          // Allow formatted multiline by normalizing whitespace.
          const compact = stmt.replace(/\s+/g, ' ').trim();
          if (!FIXME_RE.test(compact)) findings.push(`invalid test.fixme: ${compact}`);
        }
      }
    }
    if (ts.isReturnStatement(node)) findings.push('return');
    if (ts.isIfStatement(node) && node.expression.kind === ts.SyntaxKind.FalseKeyword) findings.push('if (false)');
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);
  return findings;
}

export function analyzeSpec(sourceText, fileName = 'spec.ts') {
  const sourceFile = ts.createSourceFile(fileName, sourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const initializers = collectVariableInitializers(sourceFile);
  const assertions = [];

  function visit(node) {
    if (ts.isExpressionStatement(node) && EXPECT_RE.test(node.getText(sourceFile))) {
      const tag = tagOnStatement(sourceText, sourceFile, node);
      if (tag) {
        const expectCall = findExpectCall(node);
        if (expectCall) {
          const matchers = matcherChainFromExpect(expectCall);
          const target = expectCall.arguments[0] ? expectCall.arguments[0].getText(sourceFile) : '';
          const matcherChain = matchers.map((item) => item.name).join('.');
          const matcherArgs = matchers
            .map((item) => item.args.map((arg) => normalize(arg.getText(sourceFile))).join(', '))
            .join(' | ');
          const expectedIds = new Set();
          for (const matcher of matchers) {
            for (const arg of matcher.args) collectIdentifiers(arg, expectedIds);
          }
          const deps = {};
          for (const id of expectedIds) {
            if (initializers.has(id)) deps[id] = initializers.get(id);
          }
          const { tryDepth, ifDepth } = controlDepth(node);
          assertions.push({
            tag,
            target: normalize(target),
            matcherChain,
            matcherArgs,
            deps,
            tryDepth,
            ifDepth,
            tautological: isTautologicalTarget(target),
            signature: `${tag}: ${matcherChain}(${matcherArgs}) [try=${tryDepth},if=${ifDepth}]`,
          });
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);

  return {
    assertions,
    bypasses: collectBypasses(sourceFile),
    signatures: assertions.map((item) => item.signature),
  };
}

export function compareUatSnapshots(beforeSource, afterSource, fileName = 'spec.ts') {
  const before = analyzeSpec(beforeSource, fileName);
  const after = analyzeSpec(afterSource, fileName);
  const violations = [];

  const beforeByTag = new Map();
  for (const assertion of before.assertions) {
    const list = beforeByTag.get(assertion.tag) ?? [];
    list.push(assertion);
    beforeByTag.set(assertion.tag, list);
  }
  const afterByTag = new Map();
  for (const assertion of after.assertions) {
    const list = afterByTag.get(assertion.tag) ?? [];
    list.push(assertion);
    afterByTag.set(assertion.tag, list);
  }

  for (const [tag, beforeList] of beforeByTag) {
    const afterList = afterByTag.get(tag) ?? [];
    if (afterList.length < beforeList.length) {
      violations.push(`${tag}: tagged assertion disappeared`);
      continue;
    }
    for (let i = 0; i < beforeList.length; i += 1) {
      const prev = beforeList[i];
      const next = afterList[i];
      if (next.tautological) violations.push(`${tag}: tautological assertion target is blocked`);
      if (prev.matcherChain !== next.matcherChain) {
        violations.push(`${tag}: matcher changed (${prev.matcherChain} -> ${next.matcherChain})`);
      }
      if (prev.matcherArgs !== next.matcherArgs) {
        violations.push(`${tag}: expected-value arguments changed`);
      }
      if (next.tryDepth > prev.tryDepth) violations.push(`${tag}: tagged assertion wrapped in new try/catch`);
      if (next.ifDepth > prev.ifDepth) violations.push(`${tag}: tagged assertion wrapped in new if block`);
      const prevDeps = JSON.stringify(prev.deps);
      const nextDeps = JSON.stringify(next.deps);
      if (prevDeps !== nextDeps) violations.push(`${tag}: expected-value variable initializer changed`);
    }
  }

  const beforeBypass = new Set(before.bypasses);
  for (const bypass of after.bypasses) {
    if (bypass.startsWith('invalid test.fixme')) {
      violations.push(bypass);
      continue;
    }
    if (!beforeBypass.has(bypass)) violations.push(`bypass added: ${bypass}`);
  }

  for (const assertion of after.assertions) {
    if (assertion.tautological && before.assertions.some((item) => item.tag === assertion.tag && !item.tautological)) {
      violations.push(`${assertion.tag}: tautological assertion target is blocked`);
    }
  }

  return {
    ok: violations.length === 0,
    violations: [...new Set(violations)],
    before,
    after,
  };
}

export function isValidFixmeStatement(statement) {
  return FIXME_RE.test(String(statement).replace(/\s+/g, ' ').trim());
}

export const APP_BUG_FIXME = (uat, reason, since = new Date().toISOString().slice(0, 10)) =>
  `test.fixme(true, 'APP BUG [${uat}] [ADO #PENDING] [SINCE ${since}]: ${reason}');`;
