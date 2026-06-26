# budget-plan

Allocate a fixed context window across named sections before sending text to a model.

The planner reads token caps and priorities from an INI file, then reports each section's share, unused tokens, and overflow.

```sh
node --experimental-strip-types src/cli.ts examples/plan.ini --window 8192
```

`examples/plan.ini` uses sections such as `[system]`, `[git-hooks]`, and `[tests]`. Add `--json` for machine-readable output.
