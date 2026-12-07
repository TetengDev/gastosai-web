import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TOAST_MS, showToast } from "./toast";

describe("showToast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.querySelectorAll("[data-toast]").forEach((n) => n.remove());
  });

  const toasts = () => document.querySelectorAll('[role="status"][data-toast]');

  it("fills an empty live region a tick later, so screen readers announce it", () => {
    showToast("Saved");
    expect(toasts()).toHaveLength(1);
    expect(toasts()[0].textContent).toBe("");

    vi.advanceTimersByTime(0);
    expect(toasts()[0].textContent).toBe("Saved");
  });

  it("keeps one toast at a time", () => {
    showToast("First");
    showToast("Second");
    vi.advanceTimersByTime(0);

    expect(toasts()).toHaveLength(1);
    expect(toasts()[0].textContent).toBe("Second");
  });

  it("goes away after TOAST_MS", () => {
    showToast("Saved");
    vi.advanceTimersByTime(TOAST_MS - 1);
    expect(toasts()).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(toasts()).toHaveLength(0);
  });

  // Add Budget keeps its Modal (z-[80]) open while the toast confirms a new category.
  it("stacks above an open modal", () => {
    showToast("Created");
    expect(toasts()[0].className).toContain("z-[90]");
  });
});
