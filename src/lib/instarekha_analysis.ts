export type InstarekhaAccount = {
  username: string;
  profileUrl: string;
  timestamp?: number;
};

export type InstarekhaAnalysis = {
  followers: InstarekhaAccount[];
  following: InstarekhaAccount[];
  mutual: InstarekhaAccount[];
  notFollowingBack: InstarekhaAccount[];
  youDontFollowBack: InstarekhaAccount[];
  pendingIncoming: InstarekhaAccount[];
  pendingOutgoing: InstarekhaAccount[];
  pendingIncomingAvailable: boolean;
  pendingOutgoingAvailable: boolean;
  unique: InstarekhaAccount[];
  importedAt: string;
  warnings: string[];
};

export function normalizeUsername(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const value = input.trim().replace(/^@+/, "").replace(/\/$/, "");
  if (!value) return null;
  if (/^(https?:\/\/)?(www\.)?instagram\.com\//i.test(value)) return usernameFromProfileUrl(value);
  if (value.length > 30 || !/^[a-zA-Z0-9._]+$/.test(value)) return null;
  return value.toLowerCase();
}

export function usernameFromProfileUrl(input: unknown): string | null {
  if (typeof input !== "string") return null;
  try {
    const url = new URL(input.startsWith("http") ? input : `https://${input}`);
    if (!/(^|\.)instagram\.com$/i.test(url.hostname)) return null;
    const segments = url.pathname.split("/").filter(Boolean);
    // Meta's HTML data exports use /_u/<username> profile links.
    // Treating the first segment ("_u") as the username collapses every
    // following account into one false account after deduplication.
    const first = segments[0]?.toLowerCase() === "_u" ? segments[1] : segments[0];
    if (!first || ["_u", "p", "reel", "reels", "stories", "explore", "accounts"].includes(first.toLowerCase())) return null;
    return normalizeUsername(first);
  } catch {
    return null;
  }
}

export function toProfileUrl(username: string): string {
  const normalized = normalizeUsername(username);
  if (!normalized) throw new Error("Invalid Instagram username");
  return `https://www.instagram.com/${normalized}/`;
}

export function deduplicateAccounts(accounts: InstarekhaAccount[]): InstarekhaAccount[] {
  const byUsername = new Map<string, InstarekhaAccount>();
  for (const account of accounts) {
    const username = normalizeUsername(account.username);
    if (!username) continue;
    const existing = byUsername.get(username);
    if (!existing) {
      byUsername.set(username, {
        username,
        profileUrl: toProfileUrl(username),
        ...(typeof account.timestamp === "number" ? { timestamp: account.timestamp } : {}),
      });
    } else if (typeof account.timestamp === "number" && (!Number.isFinite(existing.timestamp) || account.timestamp > (existing.timestamp ?? 0))) {
      // Keep the newest timestamp when duplicate records occur across split files.
      existing.timestamp = account.timestamp;
    }
  }
  return [...byUsername.values()].sort((a, b) => a.username.localeCompare(b.username));
}

export function compareInstagramLists(input: {
  followers: InstarekhaAccount[];
  following: InstarekhaAccount[];
  pendingIncoming?: InstarekhaAccount[];
  pendingOutgoing?: InstarekhaAccount[];
  pendingIncomingAvailable?: boolean;
  pendingOutgoingAvailable?: boolean;
  warnings?: string[];
}): InstarekhaAnalysis {
  const followers = deduplicateAccounts(input.followers);
  const following = deduplicateAccounts(input.following);
  const followerMap = new Map(followers.map((account) => [account.username, account]));
  const followingMap = new Map(following.map((account) => [account.username, account]));

  // For mutual accounts, retain the timestamp from the following export: it
  // represents when the account was followed by the user, which is the most
  // useful interpretation for "recently followed" sorting.
  const mutual = followers
    .filter((account) => followingMap.has(account.username))
    .map((account) => followingMap.get(account.username)!);
  const notFollowingBack = following.filter((account) => !followerMap.has(account.username));
  const youDontFollowBack = followers.filter((account) => !followingMap.has(account.username));
  // A unique account can appear in either source. Keep the newest available
  // timestamp so recent/oldest sorting has the best information available.
  const unique = deduplicateAccounts([...followers, ...following]);

  return {
    followers,
    following,
    mutual,
    notFollowingBack,
    youDontFollowBack,
    pendingIncoming: deduplicateAccounts(input.pendingIncoming ?? []),
    pendingOutgoing: deduplicateAccounts(input.pendingOutgoing ?? []),
    pendingIncomingAvailable: input.pendingIncomingAvailable ?? (input.pendingIncoming?.length ?? 0) > 0,
    pendingOutgoingAvailable: input.pendingOutgoingAvailable ?? (input.pendingOutgoing?.length ?? 0) > 0,
    unique,
    importedAt: new Date().toISOString(),
    warnings: input.warnings ?? [],
  };
}