#!/usr/bin/env node
import fs from 'node:fs';
import { buildPlannerInput } from './lib/adapter.mjs';
import { parseArgs } from './lib/cli-args.mjs';

const parsed = parseArgs(process.argv.slice(2));
const storyPath = parsed.flags.story;
const brainstormPath = parsed.flags.brainstorm;
const outPath = parsed.flags.out;
if (!storyPath || !brainstormPath || !outPath) {
  process.stderr.write('usage: adapter.mjs --story <story.json> --brainstorm <brainstorm.md> --out <planner-input.md>\n');
  process.exit(2);
}
const story = JSON.parse(fs.readFileSync(storyPath, 'utf8'));
const brainstormMd = fs.readFileSync(brainstormPath, 'utf8');
fs.writeFileSync(outPath, buildPlannerInput({ story, brainstormMd }), 'utf8');
process.stdout.write(`wrote ${outPath}\n`);
