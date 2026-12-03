import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import LoginPage from "./LoginPage";

vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ login: vi.fn() }) }));

// docs/bugs.md: these lookups once found nothing, because the labels were not tied to the inputs.
describe("LoginPage fields (TEN-548)", () => {
  it("names the email and password inputs by their labels, with sign-in autocomplete tokens", () => {
    render(<MemoryRouter><LoginPage /></MemoryRouter>);

    expect(screen.getByLabelText(/email/i)).toHaveAttribute("autocomplete", "username");
    expect(screen.getByLabelText(/password/i)).toHaveAttribute("autocomplete", "current-password");
  });
});
