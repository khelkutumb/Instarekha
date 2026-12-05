import { describe, expect, it } from "vitest";
import { serializeAccountsCsv } from "./instarekha_export";
import type { InstarekhaAccount } from "../../lib/instarekha_analysis";

const rows:InstarekhaAccount[]=[
 {username:'a"lice',profileUrl:"https://www.instagram.com/a-lice/"},
 {username:"bob",profileUrl:"https://www.instagram.com/bob/"}
];

describe("instarekha CSV export",()=>{
 it("quotes fields and escapes embedded quotes",()=>{
  const csv=serializeAccountsCsv(rows);
  expect(csv).toContain('"a""lice"');
  expect(csv).toContain('"https://www.instagram.com/bob/"');
 });
 it("supports username-only and profile URL-only exports",()=>{
  expect(serializeAccountsCsv(rows,"username")).toContain("username\\r\\n");
  expect(serializeAccountsCsv(rows,"url")).toContain("profile_url\\r\\n");
 });
});
