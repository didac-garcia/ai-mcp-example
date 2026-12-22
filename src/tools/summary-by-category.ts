import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { CategorySchema, IsoDateSchema, currentMonth, summarizeByCategory } from "../domain.js";
import type { ToolDependencies } from "./dependencies.js";
import { centsToEuros } from "./money.js";
import { TOOL_NAMES } from "./names.js";
import { success } from "./results.js";
import { DateRangeInputSchema, UNORDERED_RANGE_MESSAGE, isOrderedRange } from "./schemas.js";

export function registerSummaryByCategory(server: McpServer, { repository, now }: ToolDependencies): void {
  server.registerTool(
    TOOL_NAMES.summaryByCategory,
    {
      title: "Summarize expenses by category",
      description:
        "Returns the total spent in each category within an inclusive date range, sorted from highest to lowest, " +
        "plus the overall total. Amounts are in euros. " +
        "Give both 'from' and 'to', or neither to use the current calendar month. " +
        "Use it for questions such as 'what did I spend the most on this month?'.",
      inputSchema: DateRangeInputSchema.refine(
        (range) => (range.from === undefined) === (range.to === undefined),
        "Give both 'from' and 'to', or neither",
      ).refine(isOrderedRange, UNORDERED_RANGE_MESSAGE),
      outputSchema: {
        from: IsoDateSchema,
        to: IsoDateSchema,
        total: z.number().describe("Total in euros"),
        categories: z.array(
          z.object({ category: CategorySchema, total: z.number().describe("Total in euros"), count: z.int() }),
        ),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ from, to }) => {
      const range = from !== undefined && to !== undefined ? { from, to } : currentMonth(now());
      const summary = summarizeByCategory(await repository.getAll(), range);
      return success({
        from: summary.from,
        to: summary.to,
        total: centsToEuros(summary.totalCents),
        categories: summary.categories.map(({ category, totalCents, count }) => ({
          category,
          total: centsToEuros(totalCents),
          count,
        })),
      });
    },
  );
}
