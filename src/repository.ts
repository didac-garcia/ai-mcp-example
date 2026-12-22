import { randomUUID } from "node:crypto";
import { access, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { z } from "zod";
import { ExpenseSchema, type Expense, type NewExpense } from "./domain.js";

const ExpenseFileSchema = z.object({ expenses: z.array(ExpenseSchema) });

/** Stores expenses in a JSON file. The file is read on every call so that external edits are always visible. */
export class ExpenseRepository {
  constructor(private readonly filePath: string) {}

  async exists(): Promise<boolean> {
    try {
      await access(this.filePath);
      return true;
    } catch (error) {
      if (isFileNotFound(error)) return false;
      throw error;
    }
  }

  async getAll(): Promise<Expense[]> {
    let json: string;
    try {
      json = await readFile(this.filePath, "utf8");
    } catch (error) {
      if (isFileNotFound(error)) return [];
      throw error;
    }
    return ExpenseFileSchema.parse(JSON.parse(json)).expenses;
  }

  async add(newExpense: NewExpense): Promise<Expense> {
    const expense: Expense = { id: randomUUID(), ...newExpense };
    await this.replaceAll([...(await this.getAll()), expense]);
    return expense;
  }

  /** Returns the deleted expense, or undefined if no expense has that id. */
  async delete(id: string): Promise<Expense | undefined> {
    const expenses = await this.getAll();
    const expense = expenses.find((candidate) => candidate.id === id);
    if (expense === undefined) return undefined;

    await this.replaceAll(expenses.filter((candidate) => candidate.id !== id));
    return expense;
  }

  /**
   * Writes to a temporary file first and then renames it over the real file.
   * The rename is atomic, so a crash never leaves a half-written file.
   */
  async replaceAll(expenses: readonly Expense[]): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });
    const tempPath = `${this.filePath}.${randomUUID()}.tmp`;
    try {
      await writeFile(tempPath, `${JSON.stringify({ expenses }, null, 2)}\n`, "utf8");
      await rename(tempPath, this.filePath);
    } catch (error) {
      await rm(tempPath, { force: true });
      throw error;
    }
  }
}

function isFileNotFound(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}
