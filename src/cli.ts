import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BudgetError, parsePlan, planBudget } from './planner.ts';
import { formatJson, formatPlan } from './format.ts';

interface CliOptions {
  file: string;
  window: number;
  json: boolean;
}

const USAGE = 'usage: budget <plan.ini> --window <tokens> [--json]';

function parseArgs(argv: string[]): CliOptions {
  let file = '';
  let window = -1;
  let json = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--json') {
      json = true;
    } else if (arg === '--window') {
      const value = argv[i + 1];
      if (value === undefined) throw new BudgetError('missing value for --window');
      window = Number(value);
      i += 1;
    } else if (arg.startsWith('-')) {
      throw new BudgetError(`unknown option: ${arg}`);
    } else if (file === '') {
      file = arg;
    } else {
      throw new BudgetError(`unexpected argument: ${arg}`);
    }
  }
  if (file === '') throw new BudgetError('missing plan file');
  if (!Number.isInteger(window) || window < 0) throw new BudgetError('--window must be a non-negative integer');
  return { file, window, json };
}

export function main(argv: string[] = process.argv.slice(2)): number {
  try {
    const options = parseArgs(argv);
    const text = readFileSync(resolve(options.file), 'utf8');
    const result = planBudget(parsePlan(text), options.window);
    console.log(options.json ? formatJson(result) : formatPlan(result));
    return 0;
  } catch (error) {
    if (error instanceof BudgetError) {
      console.error(error.message);
      console.error(USAGE);
      return 2;
    }
    throw error;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exitCode = main();
}
