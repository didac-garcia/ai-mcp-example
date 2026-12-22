import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { NewExpense } from "../src/domain.js";
import { ExpenseRepository } from "../src/repository.js";

const LUNCH: NewExpense = { date: "2026-12-21", amountCents: 1200, category: "food", description: "Lunch" };

describe("ExpenseRepository", () => {
  let directory: string;
  let filePath: string;
  let repository: ExpenseRepository;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), "expenses-test-"));
    filePath = join(directory, "data", "expenses.json");
    repository = new ExpenseRepository(filePath);
  });

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  it("behaves as empty when the file does not exist", async () => {
    expect(await repository.exists()).toBe(false);
    expect(await repository.getAll()).toEqual([]);
  });

  it("persists added expenses with a generated id", async () => {
    const added = await repository.add(LUNCH);

    expect(added).toEqual({ id: expect.any(String), ...LUNCH });
    expect(await new ExpenseRepository(filePath).getAll()).toEqual([added]);
  });

  it("deletes an expense by id and returns it", async () => {
    const lunch = await repository.add(LUNCH);
    const dinner = await repository.add({ ...LUNCH, description: "Dinner" });

    expect(await repository.delete(lunch.id)).toEqual(lunch);
    expect(await repository.getAll()).toEqual([dinner]);
  });

  it("returns undefined when deleting an id that does not exist", async () => {
    await repository.add(LUNCH);

    expect(await repository.delete(crypto.randomUUID())).toBeUndefined();
    expect(await repository.getAll()).toHaveLength(1);
  });

  it("leaves no temporary files after writing", async () => {
    await repository.add(LUNCH);

    expect(await readdir(join(directory, "data"))).toEqual(["expenses.json"]);
    expect(JSON.parse(await readFile(filePath, "utf8"))).toHaveProperty("expenses");
  });

  it("rejects a file with invalid content", async () => {
    await repository.replaceAll([]);
    await writeFile(filePath, JSON.stringify({ expenses: [{ ...LUNCH, id: "not-a-uuid" }] }));

    await expect(repository.getAll()).rejects.toThrow();
  });
});
