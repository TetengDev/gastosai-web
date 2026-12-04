import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import MonthStepper from "./MonthStepper";

describe("MonthStepper", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-30T16:30:00Z")); // 00:30 Manila, 1 Dec
  });
  afterEach(() => vi.useRealTimers());

  it("names both steps and shows the month", () => {
    render(<MonthStepper month="2026-10" onChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Previous month" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next month" })).toHaveAttribute("aria-disabled", "false");
    expect(screen.getByText(/October 2026|Oct 2026/)).toBeInTheDocument();
  });

  it("marks Next aria-disabled at the current Manila month and does not step past it", () => {
    const onChange = vi.fn();
    render(<MonthStepper month="2026-12" onChange={onChange} />);
    const next = screen.getByRole("button", { name: "Next month" });
    expect(next).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(next);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("calls back with the month shifted by one, across a year boundary", () => {
    const onChange = vi.fn();
    const { rerender } = render(<MonthStepper month="2026-01" onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(onChange).toHaveBeenLastCalledWith("2025-12");

    rerender(<MonthStepper month="2025-12" onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(onChange).toHaveBeenLastCalledWith("2026-01");
  });
});
