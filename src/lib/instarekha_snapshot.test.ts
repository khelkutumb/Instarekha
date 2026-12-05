import { describe, expect, it } from "vitest";
import { compareInstagramLists, type InstarekhaAccount } from "./instarekha_analysis";
import { compareInstarekhaSnapshots, diffAccounts } from "./instarekha_snapshot";

const accounts = (names: string[]): InstarekhaAccount[] =>
  names.map((username) => ({ username, profileUrl: `https://www.instagram.com/${username}/` }));

describe("instarekha snapshot comparison", () => {
  it("finds added and removed accounts using set comparisons", () => {
    const result = diffAccounts(accounts(["alice", "bob"]), accounts(["bob", "carol"]));
    expect(result.added.map((a) => a.username)).toEqual(["carol"]);
    expect(result.removed.map((a) => a.username)).toEqual(["alice"]);
  });

  it("compares following, followers and mutual relationship changes", () => {
    const older = compareInstagramLists({ followers: accounts(["alice", "bob"]), following: accounts(["alice", "carol"]) });
    const newer = compareInstagramLists({ followers: accounts(["alice", "dana"]), following: accounts(["alice", "bob"]) });
    const result = compareInstarekhaSnapshots(older, newer);
    expect(result.following.added.map((a) => a.username)).toEqual(["bob"]);
    expect(result.following.removed.map((a) => a.username)).toEqual(["carol"]);
    expect(result.followers.added.map((a) => a.username)).toEqual(["dana"]);
    expect(result.followers.removed.map((a) => a.username)).toEqual(["bob"]);
    expect(result.mutual.added.map((a) => a.username)).toEqual([]);
    expect(result.mutual.removed.map((a) => a.username)).toEqual([]);
  });

  it("compares pending requests only when both snapshots contain that category", () => {
    const older = compareInstagramLists({
      followers: accounts(["alice"]), following: accounts(["bob"]),
      pendingIncoming: accounts(["carol"]), pendingIncomingAvailable: true,
    });
    const newer = compareInstagramLists({
      followers: accounts(["alice"]), following: accounts(["bob"]),
      pendingIncoming: accounts(["dana"]), pendingIncomingAvailable: true,
      pendingOutgoingAvailable: true,
    });
    const result = compareInstarekhaSnapshots(older, newer);
    expect(result.pendingIncoming?.added.map((a) => a.username)).toEqual(["dana"]);
    expect(result.pendingIncoming?.removed.map((a) => a.username)).toEqual(["carol"]);
    expect(result.pendingOutgoing).toBeNull();
  });

  it("handles large lists without quadratic membership scans", () => {
    const older = accounts(Array.from({ length: 20000 }, (_, index) => `user${index}`));
    const newer = accounts(Array.from({ length: 20000 }, (_, index) => `user${index + 1}`));
    const result = diffAccounts(older, newer);
    expect(result.added).toHaveLength(1);
    expect(result.removed).toHaveLength(1);
  });
});
