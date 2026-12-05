import type { InstarekhaAccount, InstarekhaAnalysis } from "../../lib/instarekha_analysis";

function downloadBlob(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Keep the object URL alive long enough for mobile browsers to start the download.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function csvCell(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

export function serializeAccountsCsv(
  accounts: InstarekhaAccount[],
  field: "both" | "username" | "url" = "both",
) {
  const header = field === "username" ? "username" : field === "url" ? "profile_url" : "username,profile_url,timestamp";
  const body = accounts.map((account) => {
    if (field === "username") return csvCell(account.username);
    if (field === "url") return csvCell(account.profileUrl);
    return [account.username, account.profileUrl, account.timestamp ?? ""].map((value) => csvCell(String(value))).join(",");
  }).join("\r\n");
  return `${header}\r\n${body}`;
}

export function serializeAccountsTxt(
  accounts: InstarekhaAccount[],
  field: "both" | "username" | "url" = "username",
): string {
  return accounts.map((account) => field === "url" ? account.profileUrl : account.username).join("\n");
}

export function serializeAccountsJson(
  accounts: InstarekhaAccount[],
  field: "both" | "username" | "url" = "both",
): string {
  const rows = accounts.map((account) => {
    if (field === "username") return account.username;
    if (field === "url") return account.profileUrl;
    return {
      username: account.username,
      profileUrl: account.profileUrl,
      ...(typeof account.timestamp === "number" ? { timestamp: account.timestamp } : {}),
    };
  });
  return JSON.stringify(rows, null, 2);
}

export function exportAccounts(
  accounts: InstarekhaAccount[],
  base: string,
  format: "txt" | "csv" | "json",
  field: "both" | "username" | "url" = "both",
) {
  if (format === "txt") {
    downloadBlob(serializeAccountsTxt(accounts, field), `${base}.txt`, "text/plain;charset=utf-8");
  } else if (format === "csv") {
    downloadBlob(serializeAccountsCsv(accounts, field), `${base}.csv`, "text/csv;charset=utf-8");
  } else {
    downloadBlob(serializeAccountsJson(accounts, field), `${base}.json`, "application/json;charset=utf-8");
  }
}

export function exportReport(analysis: InstarekhaAnalysis) {
  const report = {
    product: "insta rekha",
    generatedAt: new Date().toISOString(),
    snapshot: true,
    summary: {
      totalFollowers: analysis.followers.length,
      totalFollowing: analysis.following.length,
      mutualFollowers: analysis.mutual.length,
      notFollowingBack: analysis.notFollowingBack.length,
      youDontFollowBack: analysis.youDontFollowBack.length,
      pendingIncoming: analysis.pendingIncoming.length,
      pendingOutgoing: analysis.pendingOutgoing.length,
      uniqueAccounts: analysis.unique.length,
    },
    categories: {
      followers: analysis.followers,
      following: analysis.following,
      mutual: analysis.mutual,
      notFollowingBack: analysis.notFollowingBack,
      youDontFollowBack: analysis.youDontFollowBack,
      pendingIncoming: analysis.pendingIncoming,
      pendingOutgoing: analysis.pendingOutgoing,
      unique: analysis.unique,
    },
    warnings: analysis.warnings,
  };
  downloadBlob(JSON.stringify(report, null, 2), "instarekha_complete_report.json", "application/json;charset=utf-8");
}
