import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { CategorySchema, IsoDateSchema, toIsoDate } from "../domain.js";
import type { ToolDependencies } from "./dependencies.js";
import { eurosToCents } from "./money.js";
import { TOOL_NAMES } from "./names.js";
import { success } from "./results.js";
import { ExpenseOutputSchema, toExpenseOutput } from "./schemas.js";

export function registerAddExpense(server: McpServer, { repository, now }: ToolDependencies): void {
  server.registerTool(
    TOOL_NAMES.addExpense,
    {
      title: "Add an expense",
      description:
        "Records a new expense and returns it with its generated id. " +
        "If no date is given, today's date is used.",
      inputSchema: {
        amount: z.number().positive().multipleOf(0.01).describe("Amount in euros, with at most two decimals"),
        category: CategorySchema,
        description: z.string().trim().min(1).max(200).describe("Short description, such as 'Lunch at work'"),
        date: IsoDateSchema.optional().describe("Date of the expense (YYYY-MM-DD). Defaults to today"),
      },
      outputSchema: { expense: ExpenseOutputSchema },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
    },
    async ({ amount, category, description, date }) => {
      const expense = await repository.add({
        date: date ?? toIsoDate(now()),
        amountCents: eurosToCents(amount),
        category,
        description,
      });
      return success({ expense: toExpenseOutput(expense) });
    },
  );
}
