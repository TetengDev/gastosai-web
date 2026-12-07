import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TOAST_MS, showToast } from "./toast";

describe("showToast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.replaceChildren();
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

  // Over Add Budget's open modal it must not swallow taps meant for Save or Cancel.
  it("lets clicks through", () => {
    showToast("Created");
    expect(toasts()[0]).toHaveClass("pointer-events-none");
  });

  // A screen reader confined to an open aria-modal dialog ignores a live region outside it.
  it("goes inside the topmost open modal dialog", () => {
    const outer = document.createElement("div");
    outer.setAttribute("aria-modal", "true");
    const inner = document.createElement("div");
    inner.setAttribute("aria-modal", "true");
    document.body.append(outer, inner);

    showToast("Created");
    expect(toasts()).toHaveLength(1);
    expect(toasts()[0].parentElement).toBe(inner);
    // At the bottom it would cover the dialog's Save and Cancel row.
    expect(toasts()[0]).toHaveClass("top-6");
    expect(toasts()[0]).not.toHaveClass("bottom-6");
  });

  it("goes on <body> when no modal is open", () => {
    showToast("Saved");
    expect(toasts()[0].parentElement).toBe(document.body);
    expect(toasts()[0]).toHaveClass("bottom-6");
  });
});
