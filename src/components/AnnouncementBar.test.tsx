import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import AnnouncementBar from "./AnnouncementBar";

beforeEach(() => localStorage.clear());

describe("AnnouncementBar — phone width (TEN-585)", () => {
  // jsdom cannot measure layout, so this guards the height rule itself:
  // a fixed h-9 clipped the wrapped text at 390 wide.
  it("grows with its content instead of fixing the height at 36px", () => {
    render(
      <MemoryRouter>
        <AnnouncementBar />
      </MemoryRouter>,
    );
    const bar = screen.getByRole("button", { name: "Dismiss announcement" }).parentElement!;
    expect(bar.classList).not.toContain("h-9");
    expect(bar.classList).toContain("min-h-9");
  });
});
