import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerAddExpense } from "./tools/add-expense.js";
import { registerDeleteExpense } from "./tools/delete-expense.js";
import type { ToolDependencies } from "./tools/dependencies.js";
import { registerListExpenses } from "./tools/list-expenses.js";
import { registerSummaryByCategory } from "./tools/summary-by-category.js";

export function createServer(dependencies: ToolDependencies): McpServer {
  const server = new McpServer({ name: "expenses", version: "1.0.0" });

  registerListExpenses(server, dependencies);
  registerSummaryByCategory(server, dependencies);
  registerAddExpense(server, dependencies);
  registerDeleteExpense(server, dependencies);

  return server;
}
