import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { getExpensesPage } from "../api/expenses";
import { useExpenses } from "./useExpenses";

vi.mock("../api/expenses", () => ({
  getExpensesPage: vi.fn().mockResolvedValue({ content: [], totalElements: 42, last: false }),
  createExpense: vi.fn(),
  updateExpense: vi.fn(),
  deleteExpense: vi.fn(),
  deleteAllExpenses: vi.fn(),
}));

describe("useExpenses", () => {
  it("reads the all-time total from a one-row page and exposes only what Expenses reads", async () => {
    const { result } = renderHook(() => useExpenses());
    await waitFor(() => expect(result.current.total).toBe(42));
    expect(getExpensesPage).toHaveBeenCalledWith({ page: 0, size: 1 });
    expect(Object.keys(result.current).sort()).toEqual(
      ["add", "error", "loading", "refresh", "remove", "removeAll", "total", "update"],
    );
  });
});
