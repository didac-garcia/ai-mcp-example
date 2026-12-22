import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { ToolDependencies } from "./dependencies.js";
import { TOOL_NAMES } from "./names.js";
import { failure, success } from "./results.js";
import { ExpenseOutputSchema, toExpenseOutput } from "./schemas.js";

export function registerDeleteExpense(server: McpServer, { repository }: ToolDependencies): void {
  server.registerTool(
    TOOL_NAMES.deleteExpense,
    {
      title: "Delete an expense",
      description:
        "Permanently deletes one expense by its id and returns the deleted expense. " +
        `Use ${TOOL_NAMES.listExpenses} first to find the id.`,
      inputSchema: { id: z.uuid().describe("Id of the expense to delete") },
      outputSchema: { expense: ExpenseOutputSchema },
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
    },
    async ({ id }) => {
      const expense = await repository.delete(id);
      if (expense === undefined) {
        return failure(`No expense found with id '${id}'. Use ${TOOL_NAMES.listExpenses} to see the existing ids.`);
      }
      return success({ expense: toExpenseOutput(expense) });
    },
  );
}
