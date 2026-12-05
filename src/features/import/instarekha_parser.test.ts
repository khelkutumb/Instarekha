import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { parseInstagramFiles } from "./instarekha_parser";

const followers = JSON.stringify([{string_list_data:[{value:"alice",href:"https://www.instagram.com/alice/",timestamp:1700000000}]},{string_list_data:[{value:"bob",href:"https://www.instagram.com/bob/"}]}]);
const following = JSON.stringify({relationships_following:[{string_list_data:[{value:"alice",href:"https://www.instagram.com/alice/"}]},{string_list_data:[{value:"carol",href:"https://www.instagram.com/carol/"}]}]});

describe("Instagram export parser",()=>{
 it("parses follower and following JSON files while ignoring unrelated selected media",async()=>{
  const unrelatedMedia=new File([""],"large-video.mp4",{type:"video/mp4"});
  Object.defineProperty(unrelatedMedia,"size",{value:200*1024*1024});
  const result=await parseInstagramFiles([
   new File([followers],"followers_1.json",{type:"application/json"}),
   new File([following],"following.json",{type:"application/json"}),
   unrelatedMedia
  ]);
  expect(result.followers.map(a=>a.username)).toEqual(["alice","bob"]);
  expect(result.following.map(a=>a.username)).toEqual(["alice","carol"]);
  expect(result.mutual.map(a=>a.username)).toEqual(["alice"]);
  expect(result.notFollowingBack.map(a=>a.username)).toEqual(["carol"]);
  expect(result.youDontFollowBack.map(a=>a.username)).toEqual(["bob"]);
 });
 it("uses the parent title when Instagram relationship entries omit value and href",async()=>{
  const titleBasedFollowers = JSON.stringify([
   {title:"title_only_follower",string_list_data:[{timestamp:1700000000}]},
   {title:"another_title_follower",string_list_data:[]}
  ]);
  const titleBasedFollowing = JSON.stringify({
   relationships_following:[
    {title:"title_only_mutual",string_list_data:[{timestamp:1700000100}]},
    {title:"title_only_following",string_list_data:[]}
   ]
  });
  const result = await parseInstagramFiles([
   new File([titleBasedFollowers],"followers_1.json"),
   new File([titleBasedFollowing],"following.json")
  ]);
  expect(result.followers.map(a=>a.username)).toEqual(["another_title_follower","title_only_follower"]);
  expect(result.following.map(a=>a.username)).toEqual(["title_only_following","title_only_mutual"]);
  expect(result.followers.find(a=>a.username==="title_only_follower")?.timestamp).toBe(1700000000);
 });

 it("combines split follower JSON files",async()=>{
  const result=await parseInstagramFiles([
   new File([followers],"followers_1.json"),
   new File([JSON.stringify([{string_list_data:[{value:"dana"}]}])],"followers_2.json"),
   new File([following],"following_1.json"),
   new File([JSON.stringify([{string_list_data:[{value:"erin"}]}])],"following_2.json")
  ]);
  expect(result.followers.map(a=>a.username)).toEqual(["alice","bob","dana"]);
  expect(result.following.map(a=>a.username)).toEqual(["alice","carol","erin"]);
  expect(result.warnings.some(w=>w.includes("Combined 2 follower export files"))).toBe(true);
  expect(result.warnings.some(w=>w.includes("Combined 2 following export files"))).toBe(true);
 });
 it("parses compatible HTML exports without executing markup",async()=>{
  const html='<html><body><a href="https://www.instagram.com/alice/">alice</a><a href="https://www.instagram.com/bob/">bob</a><script>window.__bad=true</script></body></html>';
  const result=await parseInstagramFiles([
   new File([html],"followers.html",{type:"text/html"}),
   new File(['<a href="https://www.instagram.com/alice/">alice</a>'],"following.html",{type:"text/html"})
  ]);
  expect(result.followers.map(a=>a.username)).toEqual(["alice","bob"]);
  expect(result.mutual.map(a=>a.username)).toEqual(["alice"]);
  expect((window as Window & {__bad?:boolean}).__bad).toBeUndefined();
 });
 it("ignores unrelated Instagram profile links outside exported /_u/ relationship entries", async () => {
  const html = [
    '<a href="https://www.instagram.com/_u/real_follower/">real_follower</a>',
    '<a href="https://www.instagram.com/unrelated_header_account/">unrelated_header_account</a>',
    '<a href="https://www.instagram.com/p/ABC123/">post link</a>',
    '<a href="https://example.com/_u/not_instagram/">external link</a>',
  ].join("");
  const result = await parseInstagramFiles([
    new File([html], "followers.html", { type: "text/html" }),
    new File(['<a href="https://www.instagram.com/_u/real_following/">real_following</a>'], "following.html", { type: "text/html" }),
  ]);
  expect(result.followers.map(a => a.username)).toEqual(["real_follower"]);
  expect(result.following.map(a => a.username)).toEqual(["real_following"]);
  expect(result.notFollowingBack.map(a => a.username)).toEqual(["real_following"]);
  expect(result.youDontFollowBack.map(a => a.username)).toEqual(["real_follower"]);
 });

 it("compares both Instagram HTML export lists using Meta /_u/<username> links", async () => {
  const followerHtml = '<a href="https://www.instagram.com/_u/alice/">alice</a><a href="https://www.instagram.com/_u/bob/">bob</a>';
  const followingHtml = '<a href="https://www.instagram.com/_u/alice/">alice</a><a href="https://www.instagram.com/_u/carol/">carol</a>';
  const result = await parseInstagramFiles([
   new File([followerHtml], "followers.html", { type: "text/html" }),
   new File([followingHtml], "following.html", { type: "text/html" }),
  ]);
  expect(result.followers.map(a => a.username)).toEqual(["alice", "bob"]);
  expect(result.following.map(a => a.username)).toEqual(["alice", "carol"]);
  expect(result.mutual.map(a => a.username)).toEqual(["alice"]);
  expect(result.notFollowingBack.map(a => a.username)).toEqual(["carol"]);
  expect(result.youDontFollowBack.map(a => a.username)).toEqual(["bob"]);
  expect(result.mutual.length + result.notFollowingBack.length).toBe(result.following.length);
  expect(result.mutual.length + result.youDontFollowBack.length).toBe(result.followers.length);
 });

 it("reads original ZIP archives with unrelated media and allows archives above 100 MB",async()=>{
  const zip=new JSZip();
  zip.file("connections/followers_and_following/followers_1.json",followers);
  zip.file("connections/followers_and_following/following.json",following);
  zip.file("media/example-video.mp4","unrelated media is ignored");
  for(let index=0;index<5001;index+=1)zip.file(`media/photo-${index}.jpg`,"x");
  const blob=await zip.generateAsync({type:"blob"});
  const file=new File([blob],"instagram-export.zip",{type:"application/zip"});
  Object.defineProperty(file,"size",{value:101*1024*1024});
  const result=await parseInstagramFiles([file]);
  expect(result.followers).toHaveLength(2);
  expect(result.following).toHaveLength(2);
 });
 it("warns when a required relationship file yields no accounts",async()=>{
  const result=await parseInstagramFiles([
    new File(["[]"],"followers_1.json"),
    new File([following],"following.json"),
  ]);
  expect(result.followers).toHaveLength(0);
  expect(result.warnings.some(w=>w.includes("No accounts were extracted from followers_1.json"))).toBe(true);
 });
 it("reports missing required files",async()=>{
  await expect(parseInstagramFiles([new File(["[]"],"followers_1.json")])).rejects.toThrow(/Both followers and following/);
 });
 it("rejects invalid JSON",async()=>{
  await expect(parseInstagramFiles([
   new File(["{"],"followers_1.json"),
   new File([following],"following.json")
  ])).rejects.toThrow(/invalid or incomplete/);
 });
 it("handles deeply nested JSON without recursive stack overflow",async()=>{
  const deepJson = `{"child":`.repeat(5000) + '[{"string_list_data":[{"value":"deep_user"}]}]' + "}".repeat(5000);
  const result=await parseInstagramFiles([
   new File([deepJson],"followers_1.json"),
   new File([following],"following.json")
  ]);
  expect(result.followers.map(a=>a.username)).toEqual(["deep_user"]);
 });
 it("warns when only one pending-request direction is present",async()=>{
  const pending=JSON.stringify([{string_list_data:[{value:"requester"}]}]);
  const result=await parseInstagramFiles([
    new File([followers],"followers_1.json"),
    new File([following],"following.json"),
    new File([pending],"follow_requests_you've_received.json"),
  ]);
  expect(result.pendingIncomingAvailable).toBe(true);
  expect(result.pendingOutgoingAvailable).toBe(false);
  expect(result.warnings.some(w=>w.includes("Outgoing pending request data was not found"))).toBe(true);
 });
 it("recognises Instagram pending request filenames with apostrophes",async()=>{
  const pending = JSON.stringify([{string_list_data:[{value:"requester"}]}]);
  const result = await parseInstagramFiles([
    new File([followers],"followers_1.json"),
    new File([following],"following.json"),
    new File([pending],"follow_requests_you've_received.json"),
    new File([pending],"follow_requests_you've_sent.json"),
  ]);
  expect(result.pendingIncomingAvailable).toBe(true);
  expect(result.pendingOutgoingAvailable).toBe(true);
  expect(result.pendingIncoming.map(a=>a.username)).toEqual(["requester"]);
  expect(result.pendingOutgoing.map(a=>a.username)).toEqual(["requester"]);
 });
});

it("detects pending request files when the export includes them", async () => {
  const pending = JSON.stringify([{ string_list_data: [{ value: "requester" }] }]);
  const result = await parseInstagramFiles([
    new File([followers], "followers_1.json"),
    new File([following], "following.json"),
    new File([pending], "follow_requests_you_received.json"),
    new File([pending], "pending_follow_requests.json"),
  ]);
  expect(result.pendingIncomingAvailable).toBe(true);
  expect(result.pendingOutgoingAvailable).toBe(true);
  expect(result.pendingIncoming).toHaveLength(1);
  expect(result.pendingOutgoing).toHaveLength(1);
});

it("rejects original ZIP archives above the safe archive limit",async()=>{
  const oversized=new File([""],"instagram-export.zip",{type:"application/zip"});
  Object.defineProperty(oversized,"size",{value:250*1024*1024+1});
  await expect(parseInstagramFiles([oversized])).rejects.toThrow(/250 MB combined processing limit/);
});

it("rejects a selected file above the per-file size limit before reading it", async () => {
  const oversized = new File([""], "followers_1.json");
  Object.defineProperty(oversized, "size", { value: 100 * 1024 * 1024 + 1 });
  await expect(parseInstagramFiles([
    oversized,
    new File([following], "following.json"),
  ])).rejects.toThrow(/100 MB per-file limit/);
});
