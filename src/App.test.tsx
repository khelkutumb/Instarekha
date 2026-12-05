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
    const guides = screen.getByRole("button", { name: /Guides/ });
    fireEvent.click(guides);
    expect(nav).toHaveClass("open");
    expect(guides).toHaveAttribute("aria-expanded", "true");
    expect(within(nav).getByRole("link", { name: "Download Instagram data" })).toBeInTheDocument();
  });

  it("closes the mobile menu after navigating to another route", async () => {
    renderApp();
    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(screen.getByRole("button", { name: "Toggle menu" }));
    fireEvent.click(within(nav).getByRole("link", { name: "Analyze" }));
    expect(await screen.findByRole("heading", { name: "Analyze your followers" })).toBeInTheDocument();
    expect(nav).not.toHaveClass("open");
  });

  it("still renders when browser storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new DOMException("Storage disabled"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Storage disabled"); });
    renderApp();
    expect(screen.getByRole("heading", { name: /Understand your/ })).toBeInTheDocument();
  });

  it("opens the homepage file picker through its associated label and processes selected files", async () => {
    const { container } = renderApp("/");
    const input = container.querySelector("#home-export-files") as HTMLInputElement | null;
    expect(input).not.toBeNull();
    expect(input).not.toHaveAttribute("hidden");
    expect(screen.getByText("Choose files").closest("label")).toHaveAttribute("for", "home-export-files");
    const followers = new File([JSON.stringify([{ string_list_data: [{ value: "alice" }] }])], "followers_1.json", { type: "application/json" });
    const following = new File([JSON.stringify([{ string_list_data: [{ value: "bob" }] }])], "following.json", { type: "application/json" });
    fireEvent.change(input!, { target: { files: [followers, following] } });
    expect(await screen.findByText("Analysis completed")).toBeInTheDocument();
  });

  it("renders the documented import route", () => {
    renderApp("/analyze/import");
    expect(screen.getByRole("heading", { name: "Analyze your followers" })).toBeInTheDocument();
  });

  it("keeps selected pending-request accounts in the custom selection", async () => {
    const { container } = renderApp();
    const input = container.querySelector('input[type="file"]');
    expect(input).not.toBeNull();
    const followers = new File([JSON.stringify([{ string_list_data: [{ value: "alice" }] }])], "followers_1.json");
    const following = new File([JSON.stringify([{ string_list_data: [{ value: "bob" }] }])], "following.json");
    const incoming = new File([JSON.stringify([{ string_list_data: [{ value: "requester" }] }])], "follow_requests_you've_received.json");
    fireEvent.change(input!, { target: { files: [followers, following, incoming] } });
    expect(await screen.findByText("Analysis completed")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: /View results/ }));
    const chartLabels = container.querySelector(".chart-labels");
    expect(chartLabels?.textContent).toBe("FollowersFollowing");
    expect(container.querySelector(".bar-track")).toHaveAttribute("aria-label", "Followers: 1");
    expect(container.querySelector(".bar-track.secondary")).toHaveAttribute("aria-label", "Following: 1");
    fireEvent.click(await screen.findByRole("link", { name: "Incoming requests" }));
    fireEvent.click(await screen.findByRole("checkbox", { name: "Select requester" }));
    fireEvent.click(screen.getByRole("link", { name: /Custom selection/ }));
    expect(await screen.findByText("requester")).toBeInTheDocument();
  });

  it("clears the current analysis when reset is confirmed", async () => {
    const { container } = renderApp();
    const input = container.querySelector('input[type="file"]');
    const followers = new File([JSON.stringify([{ string_list_data: [{ value: "alice" }] }])], "followers_1.json");
    const following = new File([JSON.stringify([{ string_list_data: [{ value: "bob" }] }])], "following.json");
    fireEvent.change(input!, { target: { files: [followers, following] } });
    fireEvent.click(await screen.findByRole("link", { name: /View results/ }));
    fireEvent.click(screen.getByRole("button", { name: /Reset data/ }));
    fireEvent.click(screen.getByRole("button", { name: "Delete analysis" }));
    expect(await screen.findByRole("heading", { name: "Analyze your followers" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Choose your Instagram export" })).toBeInTheDocument();
  });

  it("renders a not-found page for invalid analyzer categories", () => {
    renderApp("/analyze/not-a-real-category");
    expect(screen.getByRole("heading", { name: "We couldn't find that page." })).toBeInTheDocument();
  });

  it("sorts follower accounts by their export timestamps, newest first", async () => {
    const { container } = renderApp();
    const input = container.querySelector('input[type="file"]');
    const followers = new File([JSON.stringify([
      { string_list_data: [{ value: "alice", timestamp: 100 }] },
      { string_list_data: [{ value: "bob", timestamp: 200 }] },
    ])], "followers_1.json");
    const following = new File([JSON.stringify([
      { string_list_data: [{ value: "alice", timestamp: 300 }] },
      { string_list_data: [{ value: "carol", timestamp: 400 }] },
    ])], "following.json");
    fireEvent.change(input!, { target: { files: [followers, following] } });
    fireEvent.click(await screen.findByRole("link", { name: /View results/ }));
    fireEvent.click(await screen.findByRole("link", { name: "All Followers" }));
    const names = Array.from(container.querySelectorAll(".account-meta b")).map(node => node.textContent);
    expect(names.slice(0, 2)).toEqual(["bob", "alice"]);
  });

  it("renders all published information pages without falling through to 404", () => {
    const pages = [
      ["/how-it-works", "How it works"],
      ["/guides/download-instagram-data", "Download your Instagram data"],
      ["/guides/followers-vs-following", "Followers vs following"],
      ["/privacy-security", "Privacy and security"],
      ["/faq", "Frequently asked questions"],
      ["/about", "About insta rekha"],
      ["/contact", "Contact"],
      ["/privacy-policy", "Privacy policy"],
      ["/terms", "Terms and conditions"],
      ["/disclaimer", "Disclaimer"],
    ] as const;
    for (const [path, heading] of pages) {
      const view = renderApp(path);
      expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
      view.unmount();
    }
  });

  it("renders a real not-found page for unknown routes", () => {
    renderApp("/this-route-does-not-exist");
    expect(screen.getByRole("heading", { name: "We couldn't find that page." })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to homepage" })).toBeInTheDocument();
  });
});
