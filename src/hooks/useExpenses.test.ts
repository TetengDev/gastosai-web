import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createExpense, getExpensesPage } from "../api/expenses";
import type { Expense } from "../api/expenses";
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

  it("raises the total by one on add and never takes it below 0 on remove", async () => {
    type Page = Awaited<ReturnType<typeof getExpensesPage>>;
    // The first load answers 0; the refetches each mutation triggers never land, so the total on
    // screen is the hook's own update and not the server's.
    vi.mocked(getExpensesPage)
      .mockResolvedValueOnce({ content: [], totalElements: 0, last: true } as unknown as Page)
      .mockReturnValue(new Promise<Page>(() => {}));
    vi.mocked(createExpense).mockResolvedValue({ id: 7 } as Expense);
    const { result } = renderHook(() => useExpenses());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.total).toBe(0);

    await act(() => result.current.add({} as Parameters<typeof result.current.add>[0]));
    expect(result.current.total).toBe(1);

    await act(() => result.current.remove(7));
    await act(() => result.current.remove(7));
    expect(result.current.total).toBe(0);
  });
});
