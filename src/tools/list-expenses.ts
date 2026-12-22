import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { CategorySchema, filterExpenses, sortNewestFirst } from "../domain.js";
import type { ToolDependencies } from "./dependencies.js";
import { TOOL_NAMES } from "./names.js";
import { success } from "./results.js";
import {
  DateRangeInputSchema,
  ExpenseOutputSchema,
  UNORDERED_RANGE_MESSAGE,
  isOrderedRange,
  toExpenseOutput,
} from "./schemas.js";

export function registerListExpenses(server: McpServer, { repository }: ToolDependencies): void {
  server.registerTool(
    TOOL_NAMES.listExpenses,
    {
      title: "List expenses",
      // The model reads the description to decide when to call the tool and how to use it.
      description:
        "Lists the user's personal expenses, newest first. " +
        "Optionally filters by an inclusive date range and by category. " +
        "Use it to look up individual expenses or to find the id of an expense to delete.",
      inputSchema: DateRangeInputSchema.extend({
        category: CategorySchema.optional().describe("Only return expenses in this category"),
      }).refine(isOrderedRange, UNORDERED_RANGE_MESSAGE),
      outputSchema: { expenses: z.array(ExpenseOutputSchema) },
      // Annotations are hints for the client, which may use them to decide when to ask the user to confirm.
      // They do not enforce anything.
      annotations: { readOnlyHint: true },
    },
    async (filter) => {
      const expenses = sortNewestFirst(filterExpenses(await repository.getAll(), filter));
      return success({ expenses: expenses.map(toExpenseOutput) });
    },
  );
}
