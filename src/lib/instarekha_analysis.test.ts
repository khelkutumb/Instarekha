import { describe, expect, it } from "vitest";
import {
  compareInstagramLists,
  normalizeUsername,
  usernameFromProfileUrl,
  type InstarekhaAccount,
} from "./instarekha_analysis";

const accounts = (names: string[]): InstarekhaAccount[] =>
  names.map((username) => ({ username, profileUrl: `https://www.instagram.com/${username}/` }));

describe("instarekha username normalization", () => {
  it("trims @ signs, whitespace and case", () => {
    expect(normalizeUsername("  @Anime.Vibes  ")).toBe("anime.vibes");
  });

  it("rejects malformed usernames", () => {
    expect(normalizeUsername("not a username")).toBeNull();
    expect(normalizeUsername("")).toBeNull();
  });

  it("accepts a profile URL where an export stores a URL instead of a username", () => {
    expect(normalizeUsername("https://www.instagram.com/Example_User/")).toBe("example_user");
  });

  it("extracts usernames only from Instagram profile URLs", () => {
    expect(usernameFromProfileUrl("https://www.instagram.com/Example_User/")).toBe("example_user");
    expect(usernameFromProfileUrl("https://example.com/Example_User")).toBeNull();
  });

  it("extracts usernames from Instagram HTML export /_u/<username> links", () => {
    expect(usernameFromProfileUrl("https://www.instagram.com/_u/Example_User")).toBe("example_user");
    expect(usernameFromProfileUrl("https://www.instagram.com/_u/another.account/")).toBe("another.account");
    expect(usernameFromProfileUrl("https://www.instagram.com/_u/")).toBeNull();
  });
});

describe("instarekha relationship calculations", () => {
  it("calculates mutual, not-following-back and you-dont-follow-back correctly", () => {
    const result = compareInstagramLists({
      followers: accounts(["alice", "bob", "charlie"]),
      following: accounts(["alice", "bob", "david"]),
    });
    expect(result.mutual.map((item) => item.username)).toEqual(["alice", "bob"]);
    expect(result.notFollowingBack.map((item) => item.username)).toEqual(["david"]);
    expect(result.youDontFollowBack.map((item) => item.username)).toEqual(["charlie"]);
    expect(result.unique).toHaveLength(4);
  });

  it("removes duplicates and case variants", () => {
    const result = compareInstagramLists({
      followers: accounts(["Alice", "alice", "BOB"]),
      following: accounts(["bob"]),
    });
    expect(result.followers).toHaveLength(2);
    expect(result.mutual).toHaveLength(1);
  });

  it("keeps the newest timestamp when duplicate accounts occur in split exports", () => {
    const result = compareInstagramLists({
      followers: [
        { username: "alice", profileUrl: "https://www.instagram.com/alice/", timestamp: 10 },
        { username: "ALICE", profileUrl: "https://www.instagram.com/alice/", timestamp: 30 },
      ],
      following: [],
    });
    expect(result.followers).toHaveLength(1);
    expect(result.followers[0].timestamp).toBe(30);
  });

  it("keeps pending request categories separate", () => {
    const result = compareInstagramLists({
      followers: accounts(["alice"]),
      following: accounts(["bob"]),
      pendingIncoming: accounts(["carol"]),
    });
    expect(result.pendingIncoming.map((item) => item.username)).toEqual(["carol"]);
    expect(result.pendingOutgoing).toHaveLength(0);
  });
});