import type { ExpenseRepository } from "../repository.js";

export interface ToolDependencies {
  repository: ExpenseRepository;
  /** Injected so that "today" and "this month" are testable. */
  now: () => Date;
}
