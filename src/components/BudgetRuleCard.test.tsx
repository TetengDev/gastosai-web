import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BudgetRuleCard from "./BudgetRuleCard";
import {
  getBudgetRule,
  getBudgetRuleSummary,
  putBudgetRule,
  type BudgetRule,
  type BudgetRuleSummary,
} from "../api/budgetRules";

vi.mock("../api/budgetRules", () => ({
  getBudgetRule: vi.fn(),
  getBudgetRuleSummary: vi.fn(),
  putBudgetRule: vi.fn(),
  setBudgetRuleEnabled: vi.fn(),
  assignBuckets: vi.fn(),
}));

const mockGetBudgetRule = vi.mocked(getBudgetRule);
const mockGetBudgetRuleSummary = vi.mocked(getBudgetRuleSummary);
const mockPutBudgetRule = vi.mocked(putBudgetRule);

const rule = (monthlyIncome: number): BudgetRule => ({
  enabled: true,
  ruleType: "FIFTY_THIRTY_TWENTY",
  monthlyIncome,
  needsPct: 50,
  wantsPct: 30,
  savingsPct: 20,
});

const summary: BudgetRuleSummary = {
  month: "2026-09",
  monthlyIncome: 0,
  ruleType: "FIFTY_THIRTY_TWENTY",
  buckets: [],
  unassignedSpent: 0,
};

/**
 * `monthlyIncome` is one of the four amount fields wired to `parseAmountToCentavos` by hand
 * rather than through `ExpenseModal`, so it needs its own proof that a typed amount reaches
 * the API as integer centavos and comes back as the same text.
 */
describe("BudgetRuleCard monthly income", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetBudgetRule.mockResolvedValue(rule(0));
    mockGetBudgetRuleSummary.mockResolvedValue(summary);
    mockPutBudgetRule.mockResolvedValue(rule(0));
  });

  // The percentage inputs only exist under the CUSTOM preset, which is not the default, so
  // the single spinbutton on screen is the income field.
  const incomeField = async () => {
    await screen.findByText("Budgeting Rule");
    return screen.getByRole("spinbutton");
  };

  const setup = () =>
    render(<BudgetRuleCard month="2026-09" categories={[]} onCategoriesChanged={vi.fn()} />);

  // `parseFloat("150.75") * 100` happens to be exact, but `parseFloat("1.15") * 100` is
  // 114.99999999999999 — the reason this field parses rather than multiplies.
  it.each([
    ["150.75", 15075],
    ["1.15", 115],
    ["45000.50", 4500050],
    ["45000", 4500000],
  ])("sends %s as %i centavos", async (typed, expected) => {
    setup();
    const field = await incomeField();

    fireEvent.change(field, { target: { value: typed } });
    fireEvent.click(screen.getByRole("button", { name: "Save rule" }));

    await waitFor(() => expect(mockPutBudgetRule).toHaveBeenCalledTimes(1));
    expect(mockPutBudgetRule.mock.calls[0][0].monthlyIncome).toBe(expected);
  });

  it("pre-fills the saved centavos as the decimal amount that was typed", async () => {
    mockGetBudgetRule.mockResolvedValue(rule(4500050));
    setup();

    await waitFor(async () => expect(await incomeField()).toHaveValue(45000.5));
  });

  it("refuses a third decimal place instead of rounding it into an income nobody set", async () => {
    setup();
    const field = await incomeField();

    fireEvent.change(field, { target: { value: "1000.755" } });
    fireEvent.click(screen.getByRole("button", { name: "Save rule" }));

    // Save is a plain button, not a form submit, so nothing stops this before the handler —
    // the message is the parser's own rejection.
    expect(await screen.findByText("Monthly income must be an amount like 45000 or 45000.50.")).toBeTruthy();
    expect(mockPutBudgetRule).not.toHaveBeenCalled();
  });
});

/**
 * A bucket's meter tone comes from the sign of the server's `remaining` (ruling R16) — never from
 * comparing `percentUsed` to a threshold in the browser. `BucketSummaryV2` has carried a server
 * `status` since contract 3.6.0, but the card does not read it yet.
 */
describe("BudgetRuleCard bucket meters", () => {
  const withBuckets = (buckets: BudgetRuleSummary["buckets"]): BudgetRuleSummary => ({ ...summary, buckets });
  const bucket = (over: Partial<BudgetRuleSummary["buckets"][number]>): BudgetRuleSummary["buckets"][number] => ({
    bucket: "NEEDS",
    percent: 50,
    target: 50_000,
    spent: 0,
    remaining: 50_000,
    percentUsed: 0,
    status: "ON_TRACK",
    ...over,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetBudgetRule.mockResolvedValue(rule(100_000));
  });

  const fillOf = (name: string) =>
    screen.getByRole("progressbar", { name }).querySelector<HTMLElement>('[data-testid="meter-fill"]')!;

  it("draws an overspent bucket with the over fill and says how much over", async () => {
    mockGetBudgetRuleSummary.mockResolvedValue(
      withBuckets([bucket({ bucket: "WANTS", spent: 55_000, remaining: -5_000, percentUsed: 110 })]),
    );
    render(<BudgetRuleCard month="2026-09" categories={[]} onCategoriesChanged={vi.fn()} />);

    const meter = await screen.findByRole("progressbar", { name: "Wants bucket" });
    expect(meter).toHaveAttribute("aria-valuenow", "110");
    expect(fillOf("Wants bucket")).toHaveClass("bg-warn-ink");
    expect(fillOf("Wants bucket").style.backgroundColor).toBe("");
    expect(screen.getByText("Over by ₱50.00")).toBeTruthy();
  });

  // 85% would have been amber under the old client-side threshold; the server says nothing about
  // a band here, so the bucket reads as on track while money is left.
  it("draws a bucket with money left with the on-track fill", async () => {
    mockGetBudgetRuleSummary.mockResolvedValue(
      withBuckets([bucket({ bucket: "NEEDS", spent: 45_000, remaining: 5_000, percentUsed: 85 })]),
    );
    render(<BudgetRuleCard month="2026-09" categories={[]} onCategoriesChanged={vi.fn()} />);

    await screen.findByRole("progressbar", { name: "Needs bucket" });
    expect(fillOf("Needs bucket")).toHaveClass("bg-brand");
    expect(fillOf("Needs bucket").style.backgroundColor).toBe("");
    expect(screen.getByText("₱50.00 left")).toBeTruthy();
  });
});

/**
 * The budgets page keeps this card mounted while its month stepper moves, so two quick steps can
 * leave two summary requests in flight. Only the newest month may write.
 */
describe("BudgetRuleCard month changes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetBudgetRule.mockResolvedValue(rule(100_000));
  });

  it("keeps the later month's buckets when the earlier response lands last", async () => {
    const forMonth = (month: string, spent: number): BudgetRuleSummary => ({
      ...summary,
      month,
      buckets: [{ bucket: "NEEDS", percent: 50, target: 50_000, spent, remaining: 50_000 - spent, percentUsed: spent / 500, status: "ON_TRACK" }],
    });
    let resolveOld!: (s: BudgetRuleSummary) => void;
    let resolveNew!: (s: BudgetRuleSummary) => void;
    mockGetBudgetRuleSummary
      .mockReturnValueOnce(new Promise((r) => { resolveOld = r; }))
      .mockReturnValueOnce(new Promise((r) => { resolveNew = r; }));

    const { rerender } = render(<BudgetRuleCard month="2026-09" categories={[]} onCategoriesChanged={vi.fn()} />);
    rerender(<BudgetRuleCard month="2026-08" categories={[]} onCategoriesChanged={vi.fn()} />);

    resolveNew(forMonth("2026-08", 10_000));
    expect(await screen.findByText("₱400.00 left")).toBeTruthy();
    resolveOld(forMonth("2026-09", 30_000));
    await new Promise((r) => setTimeout(r, 0));

    expect(screen.queryByText("₱200.00 left")).toBeNull();
    expect(screen.getByText("₱400.00 left")).toBeTruthy();
  });
});

describe("BudgetRuleCard load errors", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetBudgetRule.mockResolvedValue(rule(100_000));
  });

  // The error only renders once the rule is on, so the first load succeeds and a month change fails.
  it("clears a load error once a later load succeeds", async () => {
    mockGetBudgetRuleSummary
      .mockResolvedValueOnce(summary)
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValue(summary);
    const props = { categories: [], onCategoriesChanged: vi.fn() };
    const { rerender } = render(<BudgetRuleCard month="2026-09" {...props} />);
    await screen.findByText("Budgeting Rule");

    rerender(<BudgetRuleCard month="2026-08" {...props} />);
    expect(await screen.findByText("Failed to load budgeting rule.")).toBeTruthy();

    rerender(<BudgetRuleCard month="2026-07" {...props} />);
    await waitFor(() => expect(screen.queryByText("Failed to load budgeting rule.")).toBeNull());
  });
});
