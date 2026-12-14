import test from 'node:test';
import assert from 'node:assert/strict';
import { BudgetError, parsePlan, planBudget } from '../src/planner.ts';
import { formatPlan } from '../src/format.ts';

const SAMPLE = `[system]
tokens = 100
priority = 10

[hooks]
tokens = 300
priority = 5

[docs]
tokens = 200
priority = 1
`;

test('parses sections and defaults priority', () => {
  const sections = parsePlan(`[a]
tokens = 10
[b]
tokens = 20
priority = 3
`);
  assert.equal(sections.length, 2);
  assert.equal(sections[0].name, 'a');
  assert.equal(sections[0].priority, 1);
  assert.equal(sections[1].priority, 3);
});

test('allocates by priority until the window is full', () => {
  const result = planBudget(parsePlan(SAMPLE), 250);
  assert.equal(result.requested, 600);
  assert.equal(result.allocated, 250);
  assert.equal(result.unused, 0);
  assert.equal(result.overflow, 350);
  assert.deepEqual(result.sections.map((s) => s.allocated), [100, 150, 0]);
});

test('keeps all requests when they fit', () => {
  const result = planBudget(parsePlan(SAMPLE), 900);
  assert.equal(result.allocated, 600);
  assert.equal(result.unused, 300);
  assert.equal(result.overflow, 0);
});

test('keeps file order for equal priorities', () => {
  const sections = parsePlan(`[first]
tokens = 10
priority = 2
[second]
tokens = 10
priority = 2
`);
  const result = planBudget(sections, 10);
  assert.deepEqual(result.sections.map((s) => s.allocated), [10, 0]);
});

test('formats a compact table', () => {
  const result = planBudget(parsePlan(SAMPLE), 250);
  const text = formatPlan(result);
  assert.ok(text.includes('window 250 tokens'));
  assert.ok(text.includes('system'));
  assert.ok(text.includes('allocated 250 unused 0 overflow 350'));
});

test('rejects duplicate sections', () => {
  assert.throws(() => parsePlan(`[a]
tokens=1
[a]
tokens=2
`), BudgetError);
});

test('rejects malformed tokens', () => {
  assert.throws(() => parsePlan(`[a]
tokens=-1
`), BudgetError);
  assert.throws(() => parsePlan(`[a]
tokens=abc
`), BudgetError);
});

test('rejects invalid windows', () => {
  assert.throws(() => planBudget(parsePlan(`[a]
tokens=1
`), -1), BudgetError);
});
