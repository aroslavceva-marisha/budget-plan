import type { PlanResult } from './planner.ts';

function pad(value: string, width: number): string {
  return value.length >= width ? value : value + ' '.repeat(width - value.length);
}

export function formatPlan(result: PlanResult): string {
  const lines: string[] = [];
  lines.push(`window ${result.window} tokens`);
  lines.push(`${pad('section', 16)}${pad('priority', 10)}${pad('requested', 11)}${pad('allocated', 11)}`);
  for (const section of result.sections) {
    lines.push(`${pad(section.name, 16)}${pad(String(section.priority), 10)}${pad(String(section.requested), 11)}${pad(String(section.allocated), 11)}`);
  }
  lines.push(`allocated ${result.allocated} unused ${result.unused} overflow ${result.overflow}`);
  return lines.join('\n');
}

export function formatJson(result: PlanResult): string {
  return JSON.stringify(result, null, 2);
}
