import JSZip from "jszip";
import {
  compareInstagramLists,
  normalizeUsername,
  usernameFromProfileUrl,
  type InstarekhaAccount,
  type InstarekhaAnalysis,
} from "../../lib/instarekha_analysis";

type ExportKind = "followers" | "following" | "pendingIncoming" | "pendingOutgoing";

type ParsedSource = {
  kind: ExportKind;
  path: string;
  content: string;
  format: "json" | "html";
};

const MAX_FILE_BYTES = 100 * 1024 * 1024;
const MAX_ZIP_BYTES = 250 * 1024 * 1024;
const MAX_TOTAL_UNCOMPRESSED_BYTES = 250 * 1024 * 1024;
const MAX_ARCHIVE_ENTRIES = 25_000;

function classifyExportPath(path: string): { kind: ExportKind; format: "json" | "html" } | null {
  const name = (path.split("/").pop()?.toLowerCase() ?? "").replace(/['’]/g, "");
  const extension = name.endsWith(".json") ? "json" : name.endsWith(".html") || name.endsWith(".htm") ? "html" : null;
  if (!extension) return null;

  if (/^followers(?:_\d+)?\.(json|html?)$/.test(name)) return { kind: "followers", format: extension };
  if (/^following(?:_\d+)?\.(json|html?)$/.test(name)) return { kind: "following", format: extension };

  // Instagram has used apostrophes in these filenames (for example,
  // follow_requests_you've_received.json). Strip them before matching.
  if (/(follow_requests_you(?:ve)?_received|incoming.*(request|follow)|pending.*incoming)/.test(name)) {
    return { kind: "pendingIncoming", format: extension };
  }
  if (/(follow_requests_you(?:ve)?_sent|pending_follow_requests|recent_follow_requests|outgoing.*(request|follow)|pending.*outgoing)/.test(name)) {
    return { kind: "pendingOutgoing", format: extension };
  }
  return null;
}

function extractRecordsFromJson(value: unknown): InstarekhaAccount[] {
  const results: InstarekhaAccount[] = [];
  const visited = new Set<object>();
  const pending: unknown[] = [value];

  // Use an explicit stack so deeply nested, untrusted JSON cannot overflow
  // the JavaScript call stack during traversal.
  while (pending.length) {
    const node = pending.pop();
    if (!node || typeof node !== "object" || visited.has(node as object)) continue;
    visited.add(node as object);

    if (Array.isArray(node)) {
      for (let index = node.length - 1; index >= 0; index -= 1) pending.push(node[index]);
      continue;
    }

    const record = node as Record<string, unknown>;
    const stringList = record.string_list_data;
    if (Array.isArray(stringList)) {
      let extractedFromItems = false;
      for (const item of stringList) {
        if (!item || typeof item !== "object") continue;
        const data = item as Record<string, unknown>;
        // Instagram commonly puts the account name on the parent record's
        // "title" and the profile URL/timestamp inside string_list_data.
        // Some export variants omit the item's value and/or href, so retain
        // the parent title as a final fallback for this relationship record.
        const username =
          normalizeUsername(data.value) ??
          usernameFromProfileUrl(data.href) ??
          normalizeUsername(record.title);
        if (username) {
          results.push({
            username,
            profileUrl: `https://www.instagram.com/${username}/`,
            ...(typeof data.timestamp === "number" ? { timestamp: data.timestamp } : {}),
          });
          extractedFromItems = true;
        }
      }
      // A record can also have an empty string_list_data array while still
      // carrying its account name in "title".
      if (!extractedFromItems) {
        const username = normalizeUsername(record.title);
        if (username) results.push({ username, profileUrl: `https://www.instagram.com/${username}/` });
      }
      continue;
    }

    for (const child of Object.values(record)) pending.push(child);
  }

  return results;
}
function extractRecordsFromHtml(source: string): InstarekhaAccount[] {
  const parser = new DOMParser();
  const document = parser.parseFromString(source, "text/html");
  const results: InstarekhaAccount[] = [];
  // In Meta's real HTML export, each relationship is one direct child card
  // inside main[role=main]. Followers use /<username>; Following uses
  // /_u/<username> and repeats the username in the card heading. Restricting
  // extraction to these cards prevents header/footer/unrelated links leaking
  // into the relationship lists while supporting both export variants.
  const main = document.querySelector('main[role="main"]');
  if (!main) return results;

  for (const card of Array.from(main.querySelectorAll("._a6-g"))) {
    const anchors = Array.from(card.querySelectorAll("a[href]"));
    if (anchors.length !== 1) continue;
    const href = anchors[0].getAttribute("href");
    if (!href) continue;

    try {
      const url = new URL(href, "https://www.instagram.com");
      const hostname = url.hostname.toLowerCase();
      if (hostname !== "instagram.com" && hostname !== "www.instagram.com") continue;
      const segments = url.pathname.split("/").filter(Boolean);
      const usernameSegment =
        segments.length === 2 && segments[0].toLowerCase() === "_u" ? segments[1] :
        segments.length === 1 ? segments[0] : null;
      const username = normalizeUsername(usernameSegment);
      if (!username) continue;

      const heading = card.querySelector("h2, h3");
      if (heading) {
        const headingUsername = normalizeUsername(heading.textContent);
        if (!headingUsername || headingUsername !== username) continue;
      } else {
        const linkUsername = normalizeUsername(anchors[0].textContent);
        if (linkUsername !== username) continue;
      }

      results.push({ username, profileUrl: `https://www.instagram.com/${username}/` });
    } catch {
      // Ignore malformed or non-profile links in the export document.
    }
  }
  return results;
}

function parseSource(source: ParsedSource): InstarekhaAccount[] {
  if (source.format === "html") return extractRecordsFromHtml(source.content);
  let json: unknown;
  try {
    json = JSON.parse(source.content);
  } catch {
    throw new Error(`The JSON file “${source.path}” is invalid or incomplete.`);
  }
  return extractRecordsFromJson(json);
}

async function readFile(file: File): Promise<ParsedSource | null> {
  const classification = classifyExportPath(file.name);
  if (!classification) return null;
  return {
    kind: classification.kind,
    path: file.name,
    format: classification.format,
    content: await file.text(),
  };
}

async function readZip(file: File): Promise<ParsedSource[]> {
  // Do not ask JSZip to eagerly CRC-check every entry before applying our
  // archive limits. Each selected entry is still decoded and parsed below.
  const zip = await JSZip.loadAsync(file);
  const entries = Object.values(zip.files).filter((entry) => !entry.dir);
  if (entries.length > MAX_ARCHIVE_ENTRIES) {
    throw new Error("This ZIP contains too many files. Extract it on your device and select the followers/following files manually.");
  }

  // Only Instagram relationship files are extracted. Ignore unrelated media
  // in the original archive, but enforce strict limits on every file we parse.
  const supported = entries.filter((entry) => classifyExportPath(entry.name));
  let totalBytes = 0;
  for (const entry of supported) {
    const size = (entry as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize;
    if (typeof size !== "number" || !Number.isFinite(size) || size < 0) {
      throw new Error("We couldn't safely verify the contents of this ZIP archive. Extract it on your device and select the followers/following files manually.");
    }
    if (size > MAX_FILE_BYTES) {
      throw new Error("A relationship file inside this ZIP is larger than the 100 MB per-file limit.");
    }
    totalBytes += size;
    if (totalBytes > MAX_TOTAL_UNCOMPRESSED_BYTES) {
      throw new Error("The extracted relationship data is too large to process safely in one session.");
    }
  }

  const sources: ParsedSource[] = [];
  for (const entry of supported) {
    const classification = classifyExportPath(entry.name);
    if (!classification) continue;
    sources.push({
      kind: classification.kind,
      path: entry.name,
      format: classification.format,
      content: await entry.async("string"),
    });
  }
  return sources;
}

export async function parseInstagramFiles(files: File[]): Promise<InstarekhaAnalysis> {
  if (!files.length) throw new Error("Choose your Instagram followers and following export files first.");

  const sources: ParsedSource[] = [];
  let totalSelectedBytes = 0;
  for (const file of files) {
    const isZip = file.name.toLowerCase().endsWith(".zip");
    const classification = isZip ? null : classifyExportPath(file.name);
    // Ignore unrelated files selected alongside an export. They are not read,
    // counted toward the processing budget, or sent through the parser.
    if (!isZip && !classification) continue;

    totalSelectedBytes += file.size;
    if (totalSelectedBytes > MAX_ZIP_BYTES) throw new Error("The selected files exceed the 250 MB combined processing limit. For a large original Instagram archive, extract it on your device and select the followers/following JSON or HTML files.");
    if (isZip) {
      if (file.size > MAX_ZIP_BYTES) {
        throw new Error(`“${file.name}” is larger than the 250 MB ZIP limit. Extract the archive on your device and select only the followers/following JSON or HTML files.`);
      }
      try {
        sources.push(...await readZip(file));
      } catch (error) {
        if (error instanceof Error && (error.message.includes("too large") || error.message.includes("100 MB") || error.message.includes("too many files") || error.message.includes("safely verify"))) throw error;
        throw new Error("We couldn't open this ZIP archive. Try extracting it on your device and selecting the JSON or HTML files manually.");
      }
    } else {
      if (file.size > MAX_FILE_BYTES) {
        throw new Error(`“${file.name}” is larger than the 100 MB per-file limit.`);
      }
      const source = await readFile(file);
      if (source) sources.push(source);
    }
  }

  if (!sources.length) {
    throw new Error("No supported Instagram export files were detected. Select followers_1.json and following.json, or upload the original ZIP archive.");
  }

  const grouped: Record<ExportKind, InstarekhaAccount[]> = {
    followers: [],
    following: [],
    pendingIncoming: [],
    pendingOutgoing: [],
  };
  const warnings: string[] = [];
  const emptyRelationshipFiles: string[] = [];
  for (const source of sources) {
    const records = parseSource(source);
    grouped[source.kind].push(...records);
    if ((source.kind === "followers" || source.kind === "following") && records.length === 0) {
      emptyRelationshipFiles.push(source.path);
    }
  }

  if (!sources.some((source) => source.kind === "followers") || !sources.some((source) => source.kind === "following")) {
    throw new Error("Both followers and following files are required. Check that your export includes Followers and Following, then select those files.");
  }

  if (emptyRelationshipFiles.length) {
    warnings.push("No accounts were extracted from " + emptyRelationshipFiles.join(", ") + ". The file may be empty or use an unsupported Instagram export structure.");
  }
  const duplicateCounts = Object.entries(grouped).map(([kind, records]) => {
    const normalized = records.map((record) => normalizeUsername(record.username)).filter((value): value is string => Boolean(value));
    return { kind, count: normalized.length - new Set(normalized).size };
  }).filter((entry) => entry.count > 0);
  if (duplicateCounts.length) {
    warnings.push("Duplicate usernames were detected and removed: " + duplicateCounts.map((entry) => `${entry.count} in ${entry.kind}`).join(", ") + ".");
  }
  const followerFiles = sources.filter((source) => source.kind === "followers").length;
  const followingFiles = sources.filter((source) => source.kind === "following").length;
  if (followerFiles > 1) warnings.push(`Combined ${followerFiles} follower export files.`);
  if (followingFiles > 1) warnings.push(`Combined ${followingFiles} following export files.`);
  const pendingIncomingAvailable = sources.some((source) => source.kind === "pendingIncoming");
  const pendingOutgoingAvailable = sources.some((source) => source.kind === "pendingOutgoing");
  if (!pendingIncomingAvailable && !pendingOutgoingAvailable) {
    warnings.push("Pending request data was not found in the selected export. Those categories are unavailable.");
  } else {
    if (!pendingIncomingAvailable) warnings.push("Incoming pending request data was not found in the selected export.");
    if (!pendingOutgoingAvailable) warnings.push("Outgoing pending request data was not found in the selected export.");
  }

  return compareInstagramLists({
    ...grouped,
    warnings,
    pendingIncomingAvailable,
    pendingOutgoingAvailable,
  });
}