import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import RegisterPage from "./RegisterPage";

vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ register: vi.fn() }) }));
vi.mock("../api/auth", () => ({ requestMagicLink: vi.fn() }));
vi.mock("../components/GoogleSignInButton", () => ({ default: () => null }));

function renderPage() {
  render(<MemoryRouter><RegisterPage /></MemoryRouter>);
}

describe("RegisterPage fields (TEN-548)", () => {
  it("names the sign-up inputs by their labels, with sign-up autocomplete tokens", () => {
    renderPage();
    // Scoped to the sign-up form: the magic-link input below is an email field with a label too.
    const signUp = within(screen.getByRole("button", { name: "Create account" }).closest("form")!);

    expect(signUp.getByLabelText(/name/i)).toHaveAttribute("autocomplete", "name");
    expect(signUp.getByLabelText(/email/i)).toHaveAttribute("autocomplete", "username");
    expect(signUp.getByLabelText(/password/i)).toHaveAttribute("autocomplete", "new-password");
  });

  it("gives the magic-link input an accessible name from its own label", () => {
    renderPage();

    const magic = screen.getByRole("textbox", { name: "Email me a sign-in link" });
    expect(magic).toHaveAttribute("name", "magic-email");
    expect(magic).toHaveAttribute("autocomplete", "email");
  });
});
