## Expense data

The tools of the `expenses` MCP server are the only way to read or change the user's expenses. The JSON file behind them (`data/expenses.json`) is private to the server, in this checkout and in every other one.

When those tools are missing or failing, end the expense request there: tell the user that the server is unavailable and that you cannot answer without it, and suggest `npm install`, `npm run build` and reconnecting the server. Reaching the data another way (shell commands, scripts, running `dist/` or importing the repository class) counts as reading the file.

`npm run seed` replaces every expense with sample data. Run it only when the user asks for it by name or asks to reset the data; it is not a repair for the server.

## Documentation

`docs/estructura-del-codigo.md` describes the layout of `src/`. When you add, rename or remove a file there, update it in the same change if it no longer matches.

## Agent skills

### Issue tracker

Issues are tracked in this repo's GitHub Issues (via the `gh` CLI). See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
