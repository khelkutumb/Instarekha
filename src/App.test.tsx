import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "./App";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderApp(path = "/") {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  return render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
}

describe("insta rekha navigation", () => {
  it("does not close the mobile menu when a guide dropdown is opened", () => {
    renderApp();
    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(screen.getByRole("button", { name: "Toggle menu" }));
    expect(nav).toHaveClass("open");
    fireEvent.click(screen.getByRole("button", { name: /Guides/ }));
    expect(nav).toHaveClass("open");
  });

  it("closes the mobile menu after navigating to another route", async () => {
    renderApp();
    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(screen.getByRole("button", { name: "Toggle menu" }));
    fireEvent.click(within(nav).getByRole("link", { name: "Analyze" }));
    expect(await screen.findByRole("heading", { name: "Analyze your followers" })).toBeInTheDocument();
    expect(nav).not.toHaveClass("open");
  });

  it("renders the documented import route", () => {
    renderApp("/analyze/import");
    expect(screen.getByRole("heading", { name: "Analyze your followers" })).toBeInTheDocument();
  });

  it("renders a real not-found page for unknown routes", () => {
    renderApp("/this-route-does-not-exist");
    expect(screen.getByRole("heading", { name: "We couldn't find that page." })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to homepage" })).toBeInTheDocument();
  });
});
