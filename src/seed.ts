import { dataPath } from "./config.js";
import { ExpenseRepository } from "./repository.js";
import { createSampleExpenses } from "./sample-data.js";

const expenses = createSampleExpenses(new Date());
await new ExpenseRepository(dataPath).replaceAll(expenses);
console.log(`Wrote ${expenses.length} sample expenses to ${dataPath}`);
