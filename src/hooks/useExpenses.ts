import { EXPENSE_CHANGED } from "../lib/events";
import { useCallback, useEffect, useState } from "react";
import {
  createExpense,
  deleteAllExpenses,
  deleteExpense,
  getExpensesPage,
  updateExpense,
} from "../api/expenses";
import type { Expense, ExpenseRequest } from "../api/expenses";

/** The all-time expense count and the expense mutators. The month's rows are fetched by the page. */
export function useExpenses() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Only the count is read; there is no count endpoint, so ask for the smallest page.
      const data = await getExpensesPage({ page: 0, size: 1 });
      setTotal(data.totalElements);
    } catch {
      setError("Failed to load expenses");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    window.addEventListener(EXPENSE_CHANGED, load);
    return () => window.removeEventListener(EXPENSE_CHANGED, load);
  }, [load]);

  const dispatch = () => window.dispatchEvent(new CustomEvent(EXPENSE_CHANGED));

  const add = async (req: ExpenseRequest): Promise<Expense> => {
    const created = await createExpense(req);
    setTotal((t) => t + 1);
    dispatch();
    return created;
  };

  const update = async (id: number, req: ExpenseRequest): Promise<Expense> => {
    const updated = await updateExpense(id, req);
    dispatch();
    return updated;
  };

  const remove = async (id: number): Promise<void> => {
    await deleteExpense(id);
    setTotal((t) => Math.max(0, t - 1));
    dispatch();
  };

  const removeAll = async (): Promise<void> => {
    await deleteAllExpenses();
    setTotal(0);
    dispatch();
  };

  return { loading, error, total, refresh: load, add, update, remove, removeAll };
}
