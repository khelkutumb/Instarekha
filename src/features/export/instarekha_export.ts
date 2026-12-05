import type { InstarekhaAccount, InstarekhaAnalysis } from "../../lib/instarekha_analysis";

function downloadBlob(content:string,filename:string,type:string) {
  const blob=new Blob([content],{type});
  const url=URL.createObjectURL(blob);
  const anchor=document.createElement("a");
  anchor.href=url;anchor.download=filename;anchor.click();
  URL.revokeObjectURL(url);
}
function csvCell(value:string){return `"${value.replaceAll('"','""')}"`;}
export function serializeAccountsCsv(accounts:InstarekhaAccount[],field:"both"|"username"|"url"="both") {\n const header=field==="username"?"username":field==="url"?"profile_url":"username,profile_url,timestamp";\n const body=accounts.map(a=>field==="username"?csvCell(a.username):field==="url"?csvCell(a.profileUrl):[a.username,a.profileUrl,a.timestamp??""].map(v=>csvCell(String(v))).join(",")).join("\\r\\n");\n return `${header}\\r\\n${body}`;\n}
export function exportAccounts(accounts:InstarekhaAccount[],base:string,format:"txt"|"csv"|"json",field:"both"|"username"|"url"="both") {
  const rows=accounts.map(a=>field==="username"?a.username:field==="url"?a.profileUrl:{username:a.username,profileUrl:a.profileUrl,...(a.timestamp?{timestamp:a.timestamp}:{})});
  if(format==="txt")downloadBlob(accounts.map(a=>field==="url"?a.profileUrl:a.username).join("\n"),`${base}.txt`,"text/plain;charset=utf-8");
  else if(format==="csv"){const header=field==="username"?"username":field==="url"?"profile_url":"username,profile_url,timestamp";const body=accounts.map(a=>field==="username"?csvCell(a.username):field==="url"?csvCell(a.profileUrl):[a.username,a.profileUrl,a.timestamp??""].map(v=>csvCell(String(v))).join(",")).join("\r\n");downloadBlob(`${header}\r\n${body}`,`${base}.csv`,"text/csv;charset=utf-8");}
  else downloadBlob(JSON.stringify(rows,null,2),`${base}.json`,"application/json;charset=utf-8");
}
export function exportReport(analysis:InstarekhaAnalysis) {
 const report={product:"insta rekha",generatedAt:new Date().toISOString(),snapshot:true,summary:{totalFollowers:analysis.followers.length,totalFollowing:analysis.following.length,mutualFollowers:analysis.mutual.length,notFollowingBack:analysis.notFollowingBack.length,youDontFollowBack:analysis.youDontFollowBack.length,pendingIncoming:analysis.pendingIncoming.length,pendingOutgoing:analysis.pendingOutgoing.length,uniqueAccounts:analysis.unique.length},categories:{followers:analysis.followers,following:analysis.following,mutual:analysis.mutual,notFollowingBack:analysis.notFollowingBack,youDontFollowBack:analysis.youDontFollowBack,pendingIncoming:analysis.pendingIncoming,pendingOutgoing:analysis.pendingOutgoing,unique:analysis.unique},warnings:analysis.warnings};
 downloadBlob(JSON.stringify(report,null,2),"instarekha_complete_report.json","application/json;charset=utf-8");
}
