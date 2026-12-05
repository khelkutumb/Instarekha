import type { InstarekhaAccount, InstarekhaAnalysis } from "./instarekha_analysis";

export type AccountDifference = {
  added: InstarekhaAccount[];
  removed: InstarekhaAccount[];
};

export type InstarekhaSnapshotDifference = {
  following: AccountDifference;
  followers: AccountDifference;
  mutual: AccountDifference;
  pendingIncoming: AccountDifference | null;
  pendingOutgoing: AccountDifference | null;
};

export function diffAccounts(
  older: InstarekhaAccount[],
  newer: InstarekhaAccount[],
): AccountDifference {
  const olderNames = new Set(older.map((account) => account.username));
  const newerNames = new Set(newer.map((account) => account.username));
  return {
    added: newer.filter((account) => !olderNames.has(account.username)),
    removed: older.filter((account) => !newerNames.has(account.username)),
  };
}

export function compareInstarekhaSnapshots(
  older: InstarekhaAnalysis,
  newer: InstarekhaAnalysis,
): InstarekhaSnapshotDifference {
  return {
    following: diffAccounts(older.following, newer.following),
    followers: diffAccounts(older.followers, newer.followers),
    mutual: diffAccounts(older.mutual, newer.mutual),
    pendingIncoming: older.pendingIncomingAvailable && newer.pendingIncomingAvailable
      ? diffAccounts(older.pendingIncoming, newer.pendingIncoming)
      : null,
    pendingOutgoing: older.pendingOutgoingAvailable && newer.pendingOutgoingAvailable
      ? diffAccounts(older.pendingOutgoing, newer.pendingOutgoing)
      : null,
  };
}
