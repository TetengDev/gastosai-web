import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import App from "./App";
import { COLOR_SCHEME_KEY } from "./lib/colorScheme";

// The real Navbar renders the toggle under test; everything that fetches is stubbed.
vi.mock("./context/AuthContext", () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useAuth: () => ({
    user: { name: "Demo User", nickname: "Demo", avatar: null, avatarColor: null },
    isAdmin: false,
    isLoading: false,
    logout: vi.fn(),
  }),
}));
vi.mock("./hooks/useEntitlements", () => ({
  useEntitlements: () => ({ entitlements: null, has: () => true, loading: false }),
}));
vi.mock("./api/budgets", () => ({ getBudgetSummary: () => new Promise(() => {}) }));
vi.mock("./api/expenses", () => ({ getExpensesPage: () => new Promise(() => {}), createExpense: vi.fn() }));
vi.mock("./pages/Dashboard", () => ({ default: () => <p>dashboard page</p> }));
vi.mock("./components/AnnouncementBar", () => ({ default: () => null }));
vi.mock("./components/AdminViewAsToggle", () => ({ default: () => null }));
vi.mock("./components/NotificationBell", () => ({ NotificationBell: () => null }));
vi.mock("./components/TipsPopover", () => ({ default: () => null }));
vi.mock("./components/ChatWidget", () => ({ default: () => null }));
vi.mock("./components/FirstRunTour", () => ({ default: () => null }));
vi.mock("./components/Footer", () => ({ default: () => null }));

/** One media query list for the whole render, so the test can fire the `change` the hook listens to. */
let media: { matches: boolean; onchange: ((e: { matches: boolean }) => void) | null };
let meta: HTMLMetaElement;

function toggleLabel() {
  return screen.getAllByRole("button", { name: /switch to (light|dark) mode/i })[0].getAttribute("aria-label");
}

function fireStorage(key: string | null) {
  act(() => {
    window.dispatchEvent(new StorageEvent("storage", { key }));
  });
}

beforeEach(() => {
  media = { matches: false, onchange: null };
  window.matchMedia = vi.fn(() => media) as unknown as typeof window.matchMedia;
  // jsdom does not load index.html, so the meta the hook keeps in step has to exist here.
  meta = document.createElement("meta");
  meta.name = "color-scheme";
  meta.content = "light dark";
  document.head.appendChild(meta);
  window.history.pushState({}, "", "/");
});

afterEach(() => meta.remove());

describe("useColorScheme (TEN-548)", () => {
  it("follows an OS switch live when nothing is stored", () => {
    render(<App />);
    expect(toggleLabel()).toBe("Switch to dark mode");

    act(() => media.onchange?.({ matches: true }));

    expect(toggleLabel()).toBe("Switch to light mode");
    // No override, so the meta keeps deferring to the OS, and CSS follows the switch through it.
    expect(meta.content).toBe("light dark");
  });

  it("applies a scheme another tab stored, without a reload", () => {
    render(<App />);
    expect(meta.content).toBe("light dark");

    localStorage.setItem(COLOR_SCHEME_KEY, "dark");
    fireStorage(COLOR_SCHEME_KEY);

    expect(meta.content).toBe("dark");
    expect(toggleLabel()).toBe("Switch to light mode");
  });

  it("returns to the OS when another tab clears storage (key null)", () => {
    localStorage.setItem(COLOR_SCHEME_KEY, "dark");
    render(<App />);
    expect(meta.content).toBe("dark");

    localStorage.clear();
    fireStorage(null);

    expect(meta.content).toBe("light dark");
    expect(toggleLabel()).toBe("Switch to dark mode");
  });

  it("ignores a storage event for an unrelated key", () => {
    render(<App />);
    localStorage.setItem(COLOR_SCHEME_KEY, "dark");
    fireStorage("token");

    expect(meta.content).toBe("light dark");
  });
});
