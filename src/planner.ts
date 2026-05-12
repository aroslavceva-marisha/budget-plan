export class BudgetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BudgetError';
  }
}

export interface SectionBudget {
  name: string;
  tokens: number;
  priority: number;
  index: number;
}

export interface PlanResult {
  window: number;
  requested: number;
  allocated: number;
  unused: number;
  overflow: number;
  sections: Array<{
    name: string;
    requested: number;
    allocated: number;
    priority: number;
  }>;
}

const SECTION_RE = /^[a-z][a-z0-9_-]*$/;

function parseInteger(value: string, field: string, section: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new BudgetError(`${section}: ${field} must be a non-negative integer`);
  }
  return parsed;
}

export function parsePlan(text: string): SectionBudget[] {
  const sections: SectionBudget[] = [];
  let current: { name: string; tokens?: number; priority?: number } | null = null;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (line === '' || line.startsWith(';') || line.startsWith('#')) continue;
    if (line.startsWith('[') && line.endsWith(']')) {
      if (current !== null) {
        if (current.tokens === undefined) throw new BudgetError(`${current.name}: missing tokens`);
        sections.push({ name: current.name, tokens: current.tokens, priority: current.priority ?? 1, index: sections.length });
      }
      const name = line.slice(1, -1).trim();
      if (!SECTION_RE.test(name)) throw new BudgetError(`invalid section name: ${name}`);
      if (sections.some((section) => section.name === name)) {
        throw new BudgetError(`duplicate section: ${name}`);
      }
      current = { name };
      continue;
    }
    if (current === null) throw new BudgetError(`value outside section: ${line}`);
    const eq = line.indexOf('=');
    if (eq < 0) throw new BudgetError(`${current.name}: expected key=value`);
    const key = line.slice(0, eq).trim();
    const value = line.slice(eq + 1).trim();
    if (key === 'tokens') {
      current.tokens = parseInteger(value, key, current.name);
    } else if (key === 'priority') {
      current.priority = parseInteger(value, key, current.name);
    } else {
      throw new BudgetError(`${current.name}: unknown key ${key}`);
    }
  }
  if (current !== null) {
    if (current.tokens === undefined) throw new BudgetError(`${current.name}: missing tokens`);
    sections.push({ name: current.name, tokens: current.tokens, priority: current.priority ?? 1, index: sections.length });
  }
  if (sections.length === 0) throw new BudgetError('plan has no sections');
  return sections;
}

export function planBudget(sections: SectionBudget[], window: number): PlanResult {
  if (!Number.isInteger(window) || window < 0) throw new BudgetError('window must be a non-negative integer');
  const requested = sections.reduce((sum, section) => sum + section.tokens, 0);
  const ordered = [...sections].sort((a, b) => b.priority - a.priority || a.index - b.index);
  const allocatedByName = new Map<string, number>();
  let remaining = window;
  for (const section of ordered) {
    const share = Math.min(section.tokens, remaining);
    allocatedByName.set(section.name, share);
    remaining -= share;
  }
  const allocated = window - remaining;
  return {
    window,
    requested,
    allocated,
    unused: remaining,
    overflow: Math.max(0, requested - allocated),
    sections: sections.map((section) => ({
      name: section.name,
      requested: section.tokens,
      allocated: allocatedByName.get(section.name) ?? 0,
      priority: section.priority,
    })),
  };
}
