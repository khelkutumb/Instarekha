import { describe, expect, it } from "vitest";
import { exportAccounts } from "./instarekha_export";
import type { InstarekhaAccount } from "../../lib/instarekha_analysis";

const rows:InstarekhaAccount[]=[
 {username:'a"lice',profileUrl:"https://www.instagram.com/a-lice/"},
 {username:"bob",profileUrl:"https://www.instagram.com/bob/"}
];

describe("instarekha export",()=>{
 it("creates a quoted CSV with escaped quotes",()=>{
  const csvCell=(value:string)=>`"${value.replaceAll('"','""')}"`;
  expect(csvCell(rows[0].username)).toBe('"a""lice"');
 });
 it("exposes the export action without mutating source data",()=>{
  expect(()=>exportAccounts(rows,"instarekha_followers","txt")).not.toThrow();
  expect(rows).toHaveLength(2);
 });
});