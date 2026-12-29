const HINT_RE = /(well|stage|record|ticket|pad|job)[-_ ]?[A-Za-z0-9]+/i;

export function isMutatingSpec(sourceText) {
  return /@mutating\b/.test(sourceText);
}

function extractQuotedStrings(sourceText) {
  const values = [];
  const re = /(['"`])([^'"`]*?)\1/g;
  let match;
  while ((match = re.exec(sourceText))) {
    if (match[2].length >= 2) values.push(match[2]);
  }
  return values;
}

export function findHardcodedLiterals(sourceText) {
  const found = new Set();
  for (const value of extractQuotedStrings(sourceText)) {
    if (HINT_RE.test(value) || /^[A-Z]{2,}[-_]?\d{2,}$/.test(value)) found.add(value);
  }
  return [...found];
}

export function newHardcodedLiterals(beforeSource, afterSource) {
  if (!isMutatingSpec(afterSource) && !isMutatingSpec(beforeSource)) return [];
  const before = new Set(findHardcodedLiterals(beforeSource));
  return findHardcodedLiterals(afterSource).filter((item) => !before.has(item));
}
