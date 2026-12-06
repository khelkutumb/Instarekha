import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftRight, ArrowRight, BarChart3, Check, ChevronDown, CloudUpload, Copy, Download, Filter, Heart, Info, LockKeyhole, Menu, Moon, Search, ShieldCheck, Sun, Users, UserRoundCheck, UserRoundX, UserPlus, X, Clock3, Trash2, ExternalLink, ListChecks, Upload } from "lucide-react";
import { deduplicateAccounts, type InstarekhaAccount, type InstarekhaAnalysis } from "./lib/instarekha_analysis";
import { parseInstagramFiles } from "./features/import/instarekha_parser";
import { diffAccounts } from "./lib/instarekha_snapshot";
import { exportAccounts, exportReport } from "./features/export/instarekha_export";
import { PublicAdScripts, AdUnit, Smartlink } from "./components/instarekha_ads";

const navItems = [
  ["Dashboard", "/analyze", BarChart3],
  ["All Followers", "/analyze/followers", Users],
  ["All Following", "/analyze/following", UserPlus],
  ["Mutual Followers", "/analyze/mutual", Heart],
  ["Not Following Back", "/analyze/not-following-back", UserRoundX],
  ["You Don't Follow Back", "/analyze/not-followed-back", UserRoundCheck],
  ["Pending Requests", "/analyze/pending", Clock3],
  ["Unique Accounts", "/analyze/unique", ListChecks],
] as const;

const contentPages = [
  {path:"/how-it-works",title:"How it works",description:"Understand the local import, comparison and export process."},
  {path:"/guides/download-instagram-data",title:"Download your Instagram data",description:"A step-by-step guide to requesting the right export from Instagram Accounts Center."},
  {path:"/guides/followers-vs-following",title:"Followers vs following",description:"Learn what each relationship category means and how the comparison works."},
  {path:"/privacy-security",title:"Privacy and security",description:"Your Instagram export stays in your browser. We do not ask for your password."},
  {path:"/faq",title:"Frequently asked questions",description:"Answers about exports, snapshots, accuracy and privacy."},
  {path:"/about",title:"About Instarekha",description:"A simple, privacy-first tool for understanding your Instagram connections."},
  {path:"/contact",title:"Contact",description:"Get in touch with the Instarekha team."},
  {path:"/privacy-policy",title:"Privacy policy",description:"How the website handles information and privacy."},
  {path:"/terms",title:"Terms and conditions",description:"Terms for using Instarekha."},
  {path:"/disclaimer",title:"Disclaimer",description:"Important information about third-party services and export snapshots."},
];

type Theme = "light" | "dark";
type AppContext = { analysis: InstarekhaAnalysis | null; setAnalysis: (value: InstarekhaAnalysis | null) => void; selected: string[]; setSelected: (value: string[] | ((previous: string[]) => string[])) => void; reset: () => void };

import { createContext, useContext } from "react";
const AnalysisContext = createContext<AppContext | null>(null);
function useAnalysis() { const value = useContext(AnalysisContext); if (!value) throw new Error("Analysis context missing"); return value; }
function usePageMeta(title:string,description:string,path:string) {
  useEffect(()=>{
    const canonicalPath=path==="/"?"/":path.replace(/\\/+$/u,"")+"/";
    const canonicalUrl="https://instarekha.pages.dev"+canonicalPath;
    document.title=path==="/"?"Instarekha | Instagram Followers Analyzer":title==="About Instarekha"?title:title+" | Instarekha";
    const setMeta=(selector:string,value:string,attribute="content")=>{
      const element=document.querySelector(selector);
      if(element)element.setAttribute(attribute,value);
    };
    setMeta('meta[name="description"]',description);
    setMeta('link[rel="canonical"]',canonicalUrl,"href");
    setMeta('meta[property="og:title"]',path==="/"?"Instarekha | Instagram Followers Analyzer":title==="About Instarekha"?title:title+" | Instarekha");
    setMeta('meta[property="og:description"]',description);
    setMeta('meta[property="og:url"]',canonicalUrl);
    setMeta('meta[name="robots"]',path.startsWith("/analyze")||path==="/404"?"noindex,nofollow":"index,follow,max-image-preview:large");
  },[title,description,path]);
}

function Brand({compact=false}:{compact?:boolean}) {
  return <Link to="/" className="brand" aria-label="Instarekha home">
    <img className="brand-logo" src="/instarekha_logo.svg" alt="" aria-hidden="true"/>
    {!compact && <span className="brand-name">Instarekha</span>}
  </Link>;
}
function ThemeToggle({theme,onToggle}:{theme:Theme;onToggle:()=>void}) {
  return <button className="icon-button theme-toggle" onClick={onToggle} aria-label={theme==="light"?"Switch to dark mode":"Switch to light mode"}>{theme==="light"?<Moon size={17}/>:<Sun size={17}/>}</button>;
}
function Header({theme,onToggle}:{theme:Theme;onToggle:()=>void}) {
  const [menu,setMenu]=useState(false);
  const [dropdown,setDropdown]=useState<"guides"|"more"|null>(null);
  const location=useLocation();
  useEffect(()=>{setMenu(false);setDropdown(null);},[location.pathname]);
  return <header className="site-header"><div className="header-inner">
    <Brand/>
    <nav className={menu?"main-nav open":"main-nav"} aria-label="Main navigation">
      <NavLink to="/" end>Home</NavLink>
      <NavLink to="/analyze">Analyze</NavLink>
      <div className={"nav-dropdown"+(dropdown==="guides"?" expanded":"")}><button type="button" aria-haspopup="true" aria-expanded={dropdown==="guides"} onClick={()=>setDropdown(value=>value==="guides"?null:"guides")}>Guides <ChevronDown size={14}/></button><div className="dropdown-menu"><Link to="/how-it-works">How it works</Link><Link to="/guides/download-instagram-data">Download Instagram data</Link><Link to="/guides/followers-vs-following">Followers vs following</Link></div></div>
      <div className={"nav-dropdown"+(dropdown==="more"?" expanded":"")}><button type="button" aria-haspopup="true" aria-expanded={dropdown==="more"} onClick={()=>setDropdown(value=>value==="more"?null:"more")}>More <ChevronDown size={14}/></button><div className="dropdown-menu"><Link to="/privacy-security">Privacy & security</Link><Link to="/faq">FAQ</Link><Link to="/about">About</Link><Link to="/contact">Contact</Link></div></div>
    </nav>
    <div className="header-actions"><ThemeToggle theme={theme} onToggle={onToggle}/><Link className="button button-dark button-small" to="/analyze">Get started <ArrowRight size={15}/></Link><button className="icon-button mobile-menu" onClick={()=>setMenu(v=>!v)} aria-label="Toggle menu" aria-expanded={menu}>{menu?<X/>:<Menu/>}</button></div>
  </div></header>;
}
function Footer() {
  return <footer className="site-footer"><div className="footer-inner"><div><Brand/><p className="muted small">Your Instagram connections, clearly understood.</p></div><div className="footer-links"><Link to="/privacy-policy">Privacy policy</Link><Link to="/terms">Terms</Link><Link to="/disclaimer">Disclaimer</Link><Link to="/contact">Contact</Link></div><p className="small muted">Not affiliated with Instagram or Meta.</p></div></footer>;
}
function App() {
  const [analysis,setAnalysis]=useState<InstarekhaAnalysis|null>(null);
  const [selected,setSelected]=useState<string[]>([]);
  const [theme,setTheme]=useState<Theme>(()=>{try{return window.localStorage.getItem("instarekha_theme")==="dark"?"dark":"light";}catch{return "light";}});
  const location=useLocation();
  useEffect(()=>{document.documentElement.dataset.theme=theme;try{window.localStorage.setItem("instarekha_theme",theme);}catch{/* Theme still works for this tab when storage is unavailable. */}},[theme]);
  useEffect(()=>{window.scrollTo({top:0,behavior:"auto"});},[location.pathname]);
  const reset=()=>{setAnalysis(null);setSelected([]);};
  const ctx=useMemo(()=>({analysis,setAnalysis,selected,setSelected,reset}),[analysis,selected]);
  return <AnalysisContext.Provider value={ctx}><div className="app-shell"><Header theme={theme} onToggle={()=>setTheme(t=>t==="light"?"dark":"light")}/>
    <Routes>
      <Route path="/" element={<HomePage/>}/>
      <Route path="/analyze" element={<AnalyzerPage/>}/>
      <Route path="/analyze/import" element={<AnalyzerPage/>}/>
      <Route path="/analyze/results" element={<AnalyzerPage/>}/>
      <Route path="/analyze/:category" element={<CategoryPage/>}/>
      <Route path="/analyze/pending/:direction" element={<CategoryPage/>}/>
      {contentPages.map(page=><Route key={page.path} path={page.path} element={<ContentPage title={page.title} description={page.description} path={page.path}/>}/>)}
      <Route path="*" element={<NotFoundPage/>}/>
    </Routes><Footer/></div></AnalysisContext.Provider>;
}

function HomePage() {
  usePageMeta("Instagram followers analyzer","Compare Instagram followers and following privately in your browser. No login or password required.","/");
  const {analysis,setAnalysis}=useAnalysis();
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const inputRef=useRef<HTMLInputElement>(null);
  const handleFiles=async(files:File[])=>{if(!files.length||busy)return;setBusy(true);setError("");try{const result=await parseInstagramFiles(files);setAnalysis(result);}catch(e){setError(e instanceof Error?e.message:"We couldn't read those files.");}finally{setBusy(false);}};
  return <main>
    <section className="hero"><div className="hero-copy"><span className="eyebrow"><ShieldCheck size={15}/> 100% private · No login required</span><h1>Understand your<br/><span>Instagram connections.</span></h1><p className="hero-lead">See who follows you, who you follow, and which relationships are mutual. Clear insights from your own Instagram export — right in your browser.</p><div className="hero-buttons"><Link className="button button-dark" to="/analyze">Analyze your data <ArrowRight size={17}/></Link><Link className="button button-outline" to="/how-it-works">How it works</Link></div><div className="trust-points"><span><LockKeyhole size={15}/> Your data stays local</span><span><BarChart3 size={15}/> Fast relationship insights</span><span><UserRoundCheck size={15}/> No account needed</span></div></div>
      <div className="hero-art" aria-label="Illustration of an Instarekha analysis dashboard"><div className="hero-orbit"/><div className="mini-dashboard"><div className="mini-top"><Brand/><span className="snapshot-pill">Snapshot · not live data</span></div><div className="mini-content"><div className="mini-side"><b>Overview</b><span>Followers</span><span>Following</span><span>Mutual</span><span>Not following back</span></div><div className="mini-main"><h3>Analysis overview</h3><div className="mini-stats"><b>—<small>Followers</small></b><b>—<small>Following</small></b><b>—<small>Mutual</small></b></div><div className="mini-chart"><div/><div/><div/><div/><div/><div/></div></div></div></div><div className="privacy-stamp"><ShieldCheck size={22}/><b>Your privacy<br/>comes first</b></div></div>
    </section>
    <section className="upload-section" id="upload"><span className="eyebrow eyebrow-soft">Start here</span><h2>Analyze your Instagram data</h2><p className="section-lead">Choose your Instagram export files. Your data is processed locally and never uploaded.</p>
      {analysis?<div className="upload-success"><Check size={20}/><div><b>Analysis completed</b><p>{analysis.followers.length.toLocaleString()} followers and {analysis.following.length.toLocaleString()} following accounts processed.</p></div><Link className="button button-dark" to="/analyze">View results <ArrowRight size={16}/></Link></div>:<div className={"dropzone"+(busy?" is-busy":"")} aria-live="polite" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy)void handleFiles(Array.from(e.dataTransfer.files));}}><CloudUpload size={46} strokeWidth={1.7}/><h3>{busy?"Analyzing your export…":"Drop your files here"}</h3><p>or select files from your device</p><span className="file-support">Supports JSON, HTML and ZIP exports</span><label className="button button-dark file-picker-button" htmlFor="home-export-files" aria-disabled={busy}><Upload size={16}/> {busy?"Please wait":"Choose files"}</label><input id="home-export-files" ref={inputRef} className="file-input-hidden" type="file" multiple accept=".json,.html,.htm,.zip,application/json,text/html,application/zip" disabled={busy} onChange={e=>{const files=Array.from(e.currentTarget.files??[]);e.currentTarget.value="";void handleFiles(files);}}/></div>}
      {error&&<p className="error-message" role="alert">{error}</p>}<p className="privacy-note"><LockKeyhole size={14}/> Files are read in this browser. Nothing is sent to a server.</p>
    </section>
    <section className="dark-cta"><div><span className="eyebrow">Three simple steps</span><h2>Take control of your<br/>Instagram connections.</h2><p>Download your information, upload the relevant files, and understand your follower relationships.</p><Link className="button button-light" to="/guides/download-instagram-data">Get the download guide <ArrowRight size={16}/></Link></div><div className="steps"><div><b>01</b><Download/><strong>Download</strong><span>Request your data from Instagram Accounts Center.</span></div><ArrowRight/><div><b>02</b><CloudUpload/><strong>Upload</strong><span>Select the followers and following export files.</span></div><ArrowRight/><div><b>03</b><BarChart3/><strong>Understand</strong><span>Review your relationship categories privately.</span></div></div></section>
    <section className="feature-section"><div className="section-heading"><span className="eyebrow eyebrow-soft">What you can discover</span><h2>Every connection, made clear.</h2><p className="section-lead">A useful overview of your follower and following lists, based on your exported data.</p></div><div className="feature-grid">{[["Mutual followers","Find accounts that appear in both lists.",Heart],["Not following back","See accounts you follow that don't follow you back.",UserRoundX],["You don't follow back","Find followers who aren't in your following list.",UserRoundCheck],["Pending requests","Review pending requests when Instagram includes them.",Clock3]].map(([title,desc,Icon])=><article className="feature-card" key={title as string}><Icon size={22}/><h3>{title as string}</h3><p>{desc as string}</p></article>)}</div></section>
  </main>;
}

function AnalyzerPage() {
  usePageMeta("Analyze Instagram followers","Upload your Instagram data export to compare followers, following and mutual relationships privately.","/analyze");
  const {analysis,setAnalysis,reset}=useAnalysis();
  const [files,setFiles]=useState<File[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const input=useRef<HTMLInputElement>(null);
  const navigate=useNavigate();
  const run=async()=>{if(!files.length){input.current?.click();return;}setBusy(true);setError("");try{setAnalysis(await parseInstagramFiles(files));navigate("/analyze");}catch(e){setError(e instanceof Error?e.message:"Unable to analyze those files.");}finally{setBusy(false);}};
  if(analysis)return <Dashboard analysis={analysis} onReset={reset}/>;
  return <main className="analyzer-wrap"><div className="analyzer-heading"><span className="eyebrow eyebrow-soft">Private analysis workspace</span><h1>Analyze your followers</h1><p>Import your Instagram data export to compare followers and following.</p></div><div className="import-card"><div className="import-icon"><CloudUpload size={30}/></div><h2>Choose your Instagram export</h2><p>Select the original ZIP archive or the extracted followers and following files.</p><div className="dropzone compact" aria-live="polite" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy){setFiles(Array.from(e.dataTransfer.files));setError("");}}}><CloudUpload size={38}/><b>{files.length?files.map(f=>f.name).join(", "):"Drag files here or browse"}</b><span>JSON · HTML · ZIP</span><label className="button button-outline file-picker-button" htmlFor="analyzer-export-files" aria-disabled={busy}>Browse files</label><input id="analyzer-export-files" ref={input} className="file-input-hidden" type="file" multiple disabled={busy} accept=".json,.html,.htm,.zip,application/json,text/html,application/zip" onChange={e=>{const nextFiles=Array.from(e.currentTarget.files??[]);e.currentTarget.value="";setFiles(nextFiles);setError("");}}/></div><button className="button button-dark full-width" onClick={()=>void run()} disabled={busy}>{busy?"Analyzing…":"Analyze files"} <ArrowRight size={16}/></button>{error&&<p className="error-message" role="alert">{error}</p>}<div className="privacy-callout"><ShieldCheck/><span><b>Your files stay on this device.</b><br/>No login, password or server upload is required.</span></div></div><div className="download-guide-link"><Info size={17}/> Need help finding your files? <Link to="/guides/download-instagram-data">Read the download guide</Link></div></main>;
}

function Dashboard({analysis,onReset}:{analysis:InstarekhaAnalysis;onReset:()=>void}) {
  usePageMeta("Analysis dashboard","Review your Instagram follower and following relationship snapshot.","/analyze");
  const [confirmReset,setConfirmReset]=useState(false);
  const stats=[
    ["Total followers",analysis.followers.length,Users,"followers"],
    ["Total following",analysis.following.length,UserPlus,"following"],
    ["Mutual followers",analysis.mutual.length,Heart,"mutual"],
    ["Not following back",analysis.notFollowingBack.length,UserRoundX,"not-following-back"],
    ["You don't follow back",analysis.youDontFollowBack.length,UserRoundCheck,"not-followed-back"],
    ["Unique accounts",analysis.unique.length,ListChecks,"unique"],
  ] as const;
  const pending=analysis.pendingIncoming.length+analysis.pendingOutgoing.length;
  return <main className="workspace"><Sidebar/><section className="workspace-main"><div className="success-banner"><span><Check size={18}/></span><div><b>Analysis completed</b><p>Your export has been processed in this browser.</p></div><span className="snapshot-label">Snapshot · not live data</span></div><div className="page-title-row"><div><span className="eyebrow eyebrow-soft">Your overview</span><h1>Analysis dashboard</h1><p>Review the relationships found in your Instagram export.</p></div><button className="button button-outline" onClick={()=>setConfirmReset(true)}><Trash2 size={15}/> Reset data</button></div>
    <div className="stats-grid">{stats.map(([label,value,Icon,path])=><Link key={path} to={path==="unique"?"/analyze/unique":`/analyze/${path}`} className="stat-card"><span className="stat-icon"><Icon size={21}/></span><span className="stat-value">{value.toLocaleString()}</span><span className="stat-label">{label}</span><ArrowRight className="stat-arrow" size={16}/></Link>)}{(analysis.pendingIncomingAvailable||analysis.pendingOutgoingAvailable)&&<Link to="/analyze/pending" className="stat-card"><span className="stat-icon"><Clock3 size={21}/></span><span className="stat-value">{pending.toLocaleString()}</span><span className="stat-label">Pending requests</span><ArrowRight className="stat-arrow" size={16}/></Link>}</div>
    <div className="dashboard-grid"><article className="panel overview-panel"><div className="panel-heading"><div><BarChart3/><h2>Relationship overview</h2></div><span className="snapshot-label">Export snapshot</span></div><div className="bar-chart"><div className="chart-labels"><span>Followers</span><span>Following</span></div><div className="bar-track" role="img" aria-label={`Followers: ${analysis.followers.length.toLocaleString()}`}><div style={{width:`${analysis.followers.length?100:0}%`}}/><span>{analysis.followers.length.toLocaleString()}</span></div><div className="bar-track secondary" role="img" aria-label={`Following: ${analysis.following.length.toLocaleString()}`}><div style={{width:`${analysis.followers.length?Math.min(100,analysis.following.length/Math.max(1,analysis.followers.length)*100):analysis.following.length?100:0}%`}}/><span>{analysis.following.length.toLocaleString()}</span></div></div><p className="muted small">These totals come from the files you selected. They are not live Instagram counts.</p></article><article className="panel insight-panel"><div className="panel-heading"><div><BarChart3/><h2>Quick insights</h2></div></div><ul><li><Users/> <span>You have <b>{analysis.followers.length.toLocaleString()}</b> followers in this export.</span></li><li><UserPlus/> <span>You follow <b>{analysis.following.length.toLocaleString()}</b> accounts.</span></li><li><Heart/> <span><b>{analysis.mutual.length.toLocaleString()}</b> relationships are mutual.</span></li><li><UserRoundX/> <span><b>{analysis.notFollowingBack.length.toLocaleString()}</b> accounts don't follow you back.</span></li></ul></article></div>
    <div className="dashboard-actions"><Link className="button button-dark full-width" to="/analyze/not-following-back"><Users size={17}/> Review accounts not following back <ArrowRight size={17}/></Link><button className="button button-outline full-width" onClick={()=>exportReport(analysis)}><Download size={17}/> Download complete report</button></div>
    {analysis.warnings.length>0&&<div className="warning-panel"><Info/><div><b>Import notes</b>{analysis.warnings.map(w=><p key={w}>{w}</p>)}</div></div>}
    {confirmReset&&<div className="modal-backdrop"><div className="modal"><button className="modal-close" onClick={()=>setConfirmReset(false)}><X/></button><h2>Reset and delete analysis?</h2><p>This clears the imported lists and results from this page's application memory. Your original files on your device are not affected.</p><div className="modal-actions"><button className="button button-outline" onClick={()=>setConfirmReset(false)}>Cancel</button><button className="button button-dark" onClick={onReset}>Delete analysis</button></div></div></div>}
  </section></main>;
}

function Sidebar() {
  const {analysis,selected}=useAnalysis();
  return <aside className="workspace-sidebar">
    <NavLink to="/analyze" end className={({isActive})=>isActive?"side-link active":"side-link"}><BarChart3/> Dashboard</NavLink>
    <span className="side-label">Analysis pages</span>
    {navItems.slice(1).filter(([label])=>label!=="Pending Requests"||(analysis?.pendingIncomingAvailable||analysis?.pendingOutgoingAvailable)).map(([label,path,Icon])=><NavLink key={path} to={path} className={({isActive})=>isActive?"side-link active":"side-link"}><Icon/> {label}</NavLink>)}
    {selected.length>0&&<NavLink to="/analyze/selection" className="side-link"><ListChecks/> Custom selection ({selected.length})</NavLink>}
    {analysis?.pendingIncomingAvailable&&<NavLink to="/analyze/pending/incoming" className="side-link"><Clock3/> Incoming requests</NavLink>}
    {analysis?.pendingOutgoingAvailable&&<NavLink to="/analyze/pending/outgoing" className="side-link"><Clock3/> Outgoing requests</NavLink>}
    <div className="sidebar-divider"/>
    <NavLink to="/analyze/compare" className="side-link"><ArrowLeftRight/> Compare snapshots</NavLink>
    <NavLink to="/privacy-security" className="side-link"><ShieldCheck/> Privacy & security</NavLink>
    <div className="sidebar-privacy"><ShieldCheck size={25}/><b>Your privacy<br/>comes first</b><p>Analysis happens in your browser.</p></div>
  </aside>;
}

function CategoryPage() {
  const {analysis,selected,setSelected}=useAnalysis();
  const {category="",direction=""}=useParams();
  usePageMeta("Instagram relationship lists","Search, filter and export Instagram follower relationship lists.","/analyze/"+category+(direction?"/"+direction:""));
  const [query,setQuery]=useState(""),[sort,setSort]=useState("recent"),[filter,setFilter]=useState("all"),[page,setPage]=useState(1),[copyField,setCopyField]=useState("username"),[exportField,setExportField]=useState<"both"|"username"|"url">("both"),[exportFormat,setExportFormat]=useState<"txt"|"csv"|"json">("csv");
  const [notice,setNotice]=useState("");
  useEffect(()=>{setQuery("");setSort("recent");setFilter("all");setPage(1);setNotice("");},[category,direction]);
  const key=category||"pending";
  const validCategories=new Set(["followers","following","mutual","not-following-back","not-followed-back","unique","selection","pending","compare"]);
  if(!validCategories.has(key)||(category==="pending"&&direction&&!["incoming","outgoing"].includes(direction)))return <NotFoundPage/>;
  if(!analysis)return <AnalyzerPage/>;
  const data:Record<string,InstarekhaAccount[]>={followers:analysis.followers,following:analysis.following,mutual:analysis.mutual,"not-following-back":analysis.notFollowingBack,"not-followed-back":analysis.youDontFollowBack,unique:analysis.unique,selection:deduplicateAccounts([...analysis.unique,...analysis.pendingIncoming,...analysis.pendingOutgoing]).filter(a=>selected.includes(a.username)),"pending-incoming":analysis.pendingIncoming,"pending-outgoing":analysis.pendingOutgoing};
  let records=data[key]??[];
  if(key==="pending")records=[...analysis.pendingIncoming,...analysis.pendingOutgoing];
  const titles:Record<string,string>={followers:"All followers",following:"All following",mutual:"Mutual followers","not-following-back":"Not following back","not-followed-back":"You don't follow back",unique:"Unique accounts",selection:"Custom selection","pending":"Pending requests","pending-incoming":"Pending incoming requests","pending-outgoing":"Pending outgoing requests"};
  if(category==="pending"&&direction)records=data[`pending-${direction}`]??[];
  const title=titles[category==="pending"&&direction?`pending-${direction}`:key]??titles[key]??"Accounts";
  const descriptions:Record<string,string>={
    followers:"Accounts in Instagram's Followers export — people who follow this account",
    following:"Accounts in Instagram's Following export — people this account follows",
    mutual:"Accounts present in both Followers and Following exports",
    "not-following-back":"Following − Followers: accounts you follow that do not appear in your Followers export",
    "not-followed-back":"Followers − Following: accounts that follow you but do not appear in your Following export",
    unique:"The combined, de-duplicated union of your Followers and Following exports",
    selection:"Your selected accounts from the available relationship categories",
    pending:"Pending follow requests detected in the export; incoming and outgoing are kept separate",
    "pending-incoming":"Incoming requests: accounts whose follow requests are awaiting your approval",
    "pending-outgoing":"Outgoing requests: follow requests you sent that are still pending",
  };
  const description=category==="pending"&&direction?descriptions[`pending-${direction}`]:descriptions[key];

  const filtered=records.filter(a=>a.username.includes(query.trim().toLowerCase())).filter(a=>filter==="all"||(filter==="selected"?selected.includes(a.username):!selected.includes(a.username))).sort((a,b)=>{
    if(sort==="recent"||sort==="oldest"){
      const at=a.timestamp??0,bt=b.timestamp??0;
      if(at!==bt)return sort==="recent"?bt-at:at-bt;
    }
    return sort==="desc"?b.username.localeCompare(a.username):a.username.localeCompare(b.username);
  });
  const pageSize=50;
  const pageCount=Math.max(1,Math.ceil(filtered.length/pageSize));
  const pageRecords=filtered.slice((page-1)*pageSize,page*pageSize);
  const allSelected=pageRecords.length>0&&pageRecords.every(a=>selected.includes(a.username));
  const toggle=(username:string)=>setSelected(old=>old.includes(username)?old.filter(v=>v!==username):[...old,username]);
  const selectVisible=()=>setSelected(old=>allSelected?old.filter(v=>!pageRecords.some(a=>a.username===v)):[...new Set([...old,...pageRecords.map(a=>a.username)])]);
  const copy=async(value:string)=>{
    const fallback=()=>{
      const field=document.createElement("textarea");
      field.value=value;
      field.setAttribute("readonly","");
      field.style.position="fixed";
      field.style.opacity="0";
      document.body.appendChild(field);
      field.select();
      const copied=document.execCommand("copy");
      field.remove();
      if(!copied)throw new Error("Clipboard copy was not available.");
    };
    try{
      if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(value);
      else fallback();
      setNotice("Copied to clipboard");
    }catch{
      try{fallback();setNotice("Copied to clipboard");}
      catch{setNotice("Clipboard access was blocked by your browser.");}
    }
  };
  const selectedRecords=records.filter(a=>selected.includes(a.username));
  const currentExport=(items:InstarekhaAccount[],kind:"csv"|"txt"|"json")=>exportAccounts(items,`instarekha_${key.replaceAll("-","_")}`,kind,exportField);
  if(category==="compare")return <ComparisonPage analysis={analysis}/>;
  if((key==="pending"&&!analysis.pendingIncomingAvailable&&!analysis.pendingOutgoingAvailable)||(key==="pending-incoming"&&!analysis.pendingIncomingAvailable)||(key==="pending-outgoing"&&!analysis.pendingOutgoingAvailable))return <main className="analyzer-wrap"><h1>Pending request data unavailable</h1><p>Your export did not include identifiable pending request lists.</p><Link to="/analyze">Back to dashboard</Link></main>;
  return <main className="workspace"><Sidebar/><section className="workspace-main"><div className="page-title-row"><div><span className="eyebrow eyebrow-soft">Analysis category</span><h1>{title}</h1><p>{description}. Date sorting uses timestamps in the export when available; accounts without timestamps fall back to username order.</p></div><div className="category-count"><b>{records.length.toLocaleString()}</b><span>accounts</span></div></div>
    <div className="list-toolbar"><label className="search-box"><Search size={18}/><input value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}} placeholder={`Search ${title.toLowerCase()}…`}/>{query&&<button onClick={()=>setQuery("")} aria-label="Clear search"><X size={15}/></button>}</label><label className="select-wrap"><Filter size={16}/><select value={filter} onChange={e=>{setFilter(e.target.value);setPage(1);}}><option value="all">All accounts</option><option value="selected">Selected</option><option value="unselected">Unselected</option></select></label><label className="select-wrap"><select value={sort} onChange={e=>{setSort(e.target.value);setPage(1);}}><option value="recent">Most recent first</option><option value="oldest">Oldest first</option><option value="asc">Username A to Z</option><option value="desc">Username Z to A</option></select></label></div>
    <div className="bulk-toolbar"><label className="check-label"><input type="checkbox" checked={allSelected} onChange={selectVisible}/> Select page ({pageRecords.length})</label><span>{selectedRecords.length} selected in this list</span><label className="select-wrap"><select value={copyField} onChange={e=>setCopyField(e.target.value)}><option value="username">Copy usernames</option><option value="url">Copy profile URLs</option></select></label><label className="select-wrap"><select value={exportField} onChange={e=>setExportField(e.target.value as "both"|"username"|"url")}><option value="both">Export usernames + URLs</option><option value="username">Export usernames only</option><option value="url">Export URLs only</option></select></label><label className="select-wrap"><select value={exportFormat} onChange={e=>setExportFormat(e.target.value as "txt"|"csv"|"json")}><option value="txt">TXT</option><option value="csv">CSV</option><option value="json">JSON</option></select></label><div className="bulk-actions">{filtered.length>pageSize&&<button onClick={()=>{const allFilteredSelected=filtered.every(a=>selected.includes(a.username));setSelected(old=>allFilteredSelected?old.filter(v=>!filtered.some(a=>a.username===v)):[...new Set([...old,...filtered.map(a=>a.username)])]);}}>{filtered.every(a=>selected.includes(a.username))?"Deselect all":"Select all"} {filtered.length} results</button>}<button onClick={()=>void copy(selectedRecords.map(a=>copyField==="url"?a.profileUrl:a.username).join("\n"))} disabled={!selectedRecords.length}><Copy size={15}/> Copy</button><button onClick={()=>currentExport(selectedRecords,exportFormat)} disabled={!selectedRecords.length}><Download size={15}/> Export selected</button><button onClick={()=>setSelected([])} disabled={!selected.length}>Clear</button></div></div>
    <div className="account-list">{pageRecords.map(account=><article className="account-row" key={account.username}><input aria-label={`Select ${account.username}`} type="checkbox" checked={selected.includes(account.username)} onChange={()=>toggle(account.username)}/><div className="avatar-placeholder">{account.username.slice(0,1).toUpperCase()}</div><div className="account-meta"><b>{account.username}</b><span>{account.profileUrl}</span>{typeof account.timestamp==="number"&&<span>Export date: {new Date(account.timestamp*1000).toLocaleDateString()}</span>}</div><a className="button button-outline button-small" href={account.profileUrl} target="_blank" rel="noopener noreferrer">Open profile <ExternalLink size={13}/></a><button className="icon-button" onClick={()=>void copy(account.username)} aria-label={`Copy username ${account.username}`}><Copy size={16}/></button><button className="icon-button" onClick={()=>void copy(account.profileUrl)} aria-label={`Copy profile URL for ${account.username}`}><ExternalLink size={15}/></button></article>)}
    {!filtered.length&&<div className="empty-state"><Search size={26}/><b>No accounts found</b><p>Try a different search or filter.</p></div>}</div>
    <div className="list-footer"><span>Showing {pageRecords.length.toLocaleString()} of {filtered.length.toLocaleString()} filtered accounts</span><div className="pagination-actions"><button className="button button-outline button-small" disabled={page<=1} onClick={()=>setPage(p=>Math.max(1,p-1))}>Previous</button><span>Page {page} of {pageCount}</span><button className="button button-outline button-small" disabled={page>=pageCount} onClick={()=>setPage(p=>Math.min(pageCount,p+1))}>Next</button><button className="button button-outline button-small" onClick={()=>currentExport(filtered,"txt")} disabled={!filtered.length}>Download TXT</button><button className="button button-outline button-small" onClick={()=>currentExport(filtered,"csv")} disabled={!filtered.length}>Download CSV</button><button className="button button-outline button-small" onClick={()=>currentExport(filtered,"json")} disabled={!filtered.length}>Download JSON</button></div></div>
    {notice&&<div className="toast" role="status">{notice}<button onClick={()=>setNotice("")}><X size={14}/></button></div>}
  </section></main>;
}

function ComparisonPage({analysis}:{analysis:InstarekhaAnalysis}) {
  const [older,setOlder]=useState<InstarekhaAnalysis|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const input=useRef<HTMLInputElement>(null);
  const compare=async(files:File[])=>{setBusy(true);setError("");try{setOlder(await parseInstagramFiles(files));}catch(e){setError(e instanceof Error?e.message:"Unable to read the older export.");}finally{setBusy(false);}};
  const diff=diffAccounts;
  const following=older?diff(older.following,analysis.following):null;
  const followers=older?diff(older.followers,analysis.followers):null;
  const mutual=older?diff(older.mutual,analysis.mutual):null;
  const pendingIncomingComparable=Boolean(older&&older.pendingIncomingAvailable&&analysis.pendingIncomingAvailable);
  const pendingOutgoingComparable=Boolean(older&&older.pendingOutgoingAvailable&&analysis.pendingOutgoingAvailable);
  const pendingIncoming=older&&pendingIncomingComparable?diff(older.pendingIncoming,analysis.pendingIncoming):null;
  const pendingOutgoing=older&&pendingOutgoingComparable?diff(older.pendingOutgoing,analysis.pendingOutgoing):null;
  return <main className="analyzer-wrap"><div className="analyzer-heading"><span className="eyebrow eyebrow-soft">Local snapshot comparison</span><h1>Compare two exports</h1><p>Choose an older Instagram export to compare it with the analysis currently open.</p></div><div className="import-card"><h2>Older snapshot</h2><p>{older?"Older export loaded.":"This file is processed locally and is not uploaded."}</p><button className="button button-outline" onClick={()=>input.current?.click()} disabled={busy}><Upload size={16}/> {older?"Choose another export":"Choose older ZIP or files"}</button><input ref={input} hidden disabled={busy} type="file" accept=".zip,.json,.html" multiple onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value="";if(files.length)void compare(files);}}/>{busy&&<p>Reading older export…</p>}{error&&<p className="error-message">{error}</p>}
  {older&&following&&followers&&mutual&&<div className="comparison-results">
    <h3>Following changes</h3><p><b>{following.added.length}</b> newly followed · <b>{following.removed.length}</b> no longer followed</p>
    <h3>Follower changes</h3><p><b>{followers.added.length}</b> new followers · <b>{followers.removed.length}</b> lost followers</p>
    <h3>Mutual relationship changes</h3><p><b>{mutual.added.length}</b> newly mutual · <b>{mutual.removed.length}</b> no longer mutual</p>
    <h3>Pending request changes</h3>
    {pendingIncoming?<p>Incoming: <b>{pendingIncoming.added.length}</b> added · <b>{pendingIncoming.removed.length}</b> removed</p>:<p className="muted small">Incoming requests were not present in both snapshots, so this category cannot be compared reliably.</p>}
    {pendingOutgoing?<p>Outgoing: <b>{pendingOutgoing.added.length}</b> added · <b>{pendingOutgoing.removed.length}</b> removed</p>:<p className="muted small">Outgoing requests were not present in both snapshots, so this category cannot be compared reliably.</p>}
    <p className="muted small">These are differences between two export snapshots, not a live activity log. Missing, partial or differently scoped exports can make a difference appear larger or smaller than the actual change.</p>
    <button className="button button-outline" onClick={()=>setOlder(null)}>Delete older snapshot</button>
  </div>}</div></main>;
}

function NotFoundPage() {
  usePageMeta("Page not found","The page you are looking for does not exist.","/404");
  return <main className="content-page"><span className="eyebrow eyebrow-soft">404 · Not found</span><h1>We couldn't find that page.</h1><p className="content-lead">The link may be outdated or the address may be incorrect.</p><div className="hero-buttons"><Link className="button button-dark" to="/">Go to homepage <ArrowRight size={16}/></Link><Link className="button button-outline" to="/analyze">Open analyzer</Link></div></main>;
}

function ContentPage({title,description,path}:{title:string;description:string;path:string}) {
  usePageMeta(title,description,path);
  const adUnitByPath: Record<string, "native" | "468x60" | "160x300" | "320x50" | "160x600" | "300x250" | "728x90"> = {"/how-it-works":"native","/guides/download-instagram-data":"468x60","/guides/followers-vs-following":"160x300","/privacy-security":"320x50","/faq":"160x600","/about":"300x250","/contact":"728x90"};
  const content:Record<string,ReactNode>={
    "/how-it-works":<><h2>1. Download your Instagram information</h2><p>Request an export from Accounts Center. Choose JSON where available and include followers and following information.</p><h2>2. Select your export files</h2><p>Upload the ZIP archive or select the extracted followers and following files. The analyzer looks for supported file names and structures.</p><h2>3. Review your relationships</h2><p>We normalize usernames, remove duplicates and compare the two lists in your browser. You can search, select, copy and export results.</p><h2>4. Keep or clear your results</h2><p>Results remain in the current page session. Use Reset and Delete Data to clear the analysis.</p></>,
    "/guides/download-instagram-data":<><ol><li>Open Instagram and go to your profile.</li><li>Open the menu and select Accounts Center.</li><li>Choose Your information and permissions.</li><li>Select Download your information.</li><li>Request a download that includes followers and following information.</li><li>Choose JSON as the format when available. HTML is supported for compatible exports.</li><li>Download the archive, then upload the ZIP or extracted files to Instarekha.</li></ol><p>Instagram may change the names or layout of these settings. Make sure the export includes both followers and following lists.</p><p>Original ZIP archives up to 250 MB are supported, including archives with unrelated photos and videos. If your archive is larger, extract it on your device and select only the followers and following JSON or HTML files.</p></>,
    "/guides/followers-vs-following":<><h2>Followers</h2><p>Accounts listed as following you in the export.</p><h2>Following</h2><p>Accounts you follow, according to the export.</p><h2>Mutual followers</h2><p>Accounts that appear in both lists.</p><h2>Not following back</h2><p>Accounts in your following list but not in your followers list.</p><h2>You don't follow back</h2><p>Accounts in your followers list but not in your following list.</p></>,
    "/privacy-security":<><h2>Local-first analysis</h2><p>Your selected export files are read and processed in your browser. The app does not need to upload your Instagram data to compare lists.</p><h2>No Instagram login</h2><p>We never ask for your Instagram password or request access to your Instagram account. We do not scrape Instagram or automate account actions.</p><h2>Clear your data</h2><p>Use Reset and Delete Data in the analyzer to clear the current analysis from application memory. Closing the tab also ends the in-memory session.</p><h2>External profile links</h2><p>When you choose Open profile, your browser navigates to Instagram. That external service has its own privacy practices.</p></>,
    "/faq":<><h2>Is this live Instagram data?</h2><p>No. Results reflect the export you uploaded, at the time Instagram generated it.</p><h2>Do I need to log in?</h2><p>No. Basic analysis does not require registration or an account.</p><h2>Are my files uploaded?</h2><p>No. File parsing and comparison run locally in your browser.</p><h2>Why are pending requests missing?</h2><p>Instagram exports do not always include pending request files. Those categories appear only when supported data is found.</p><h2>Can I unfollow accounts automatically?</h2><p>No. Instarekha is an analysis tool. Review accounts and take any action manually on Instagram.</p><h2>Does Instarekha belong to Instagram?</h2><p>No. Instarekha is an independent tool and is not affiliated with Meta or Instagram.</p></>,
    "/about":<><p>Instarekha helps people understand their Instagram follower and following relationships using their own data export. It is designed around clarity, speed and privacy.</p><p>The core analyzer works without an account and keeps imported data in the browser.</p></>,
    "/contact":<><h2>Support and feedback</h2><p>For questions, bug reports or feedback about Instarekha, email <a href="mailto:khelkutumb@gmail.com">khelkutumb@gmail.com</a>.</p><p>Please describe the issue and your browser/device. Do not email your Instagram export, passwords, private follower lists or other sensitive account data.</p><h2>Response times</h2><p>Support is handled on a best-effort basis. Instarekha does not currently offer guaranteed response times.</p></>,
    "/privacy-policy":<><p><b>Last updated: 6 December 2026.</b></p><h2>1. Who operates this service</h2><p>Instarekha is an independent web application. For privacy questions, contact <a href="mailto:khelkutumb@gmail.com">khelkutumb@gmail.com</a>.</p><h2>2. Instagram export files</h2><p>When you use the analyzer, selected JSON, HTML or ZIP files are read and processed locally in your browser. The follower and following records are not sent to Instarekha servers, Supabase, Cloudflare R2 or advertising/analytics providers for analysis. No Instagram password or account connection is requested.</p><h2>3. Data stored by the website</h2><p>The analysis is held in the active browser tab's application memory and is not saved to an Instarekha account or remote database. Your light/dark theme preference is stored in local browser storage. Closing or reloading the tab ends the in-memory analysis. Use Reset and Delete Data to clear it immediately.</p><h2>4. External services</h2><p>The site is delivered through Cloudflare Pages. When you open an Instagram profile or follow an external link, that provider may receive standard connection information and apply its own privacy policy. We do not control third-party services.</p><h2>5. Analytics and advertising</h2><p>Cloudflare Web Analytics is configured for limited website page-view and page-performance measurements. Adsterra advertising scripts and ad units may load on public information pages, including popunder, social bar, native and banner formats. Adsterra and its partners may process standard technical and advertising information such as IP address, browser/device details, page URL, cookies or similar identifiers, and ad interactions under their own policies. The Smartlink opens an external advertising destination only when selected. Advertising scripts and display units are not intentionally loaded on the analyzer, dashboard or account-list routes. Imported Instagram files, usernames, profile URLs and relationship results are processed locally and are not intentionally included in ad requests, analytics events or advertising URLs. Do not use the site if you do not want third-party advertising technologies to load on public pages.</p><h2>6. Children's privacy</h2><p>The service is not designed to collect personal information from children. Do not submit another person's data unless you are authorized to do so.</p><h2>7. Security and limitations</h2><p>Local processing reduces data sharing but cannot guarantee the security of a device, browser extension or operating system. Keep your device updated and avoid using shared devices for sensitive exports.</p><h2>8. Your choices</h2><p>You can avoid uploading files, clear an active analysis using Reset and Delete Data, clear local site data through your browser, and choose not to open external profile links.</p><h2>9. Changes and contact</h2><p>This policy may be updated as the product changes. Material changes will be reflected on this page. Contact <a href="mailto:khelkutumb@gmail.com">khelkutumb@gmail.com</a> with privacy questions.</p></>,
    "/terms":<><p><b>Last updated: 6 December 2026.</b></p><h2>1. Acceptance and eligibility</h2><p>By using Instarekha, you agree to these terms. Use the service only where legally permitted and only with information you are authorized to access.</p><h2>2. What the service does</h2><p>Instarekha compares follower and following information contained in an Instagram data export supplied by you. It does not connect to Instagram, access live account data, scrape profiles or control an Instagram account.</p><h2>3. Your responsibilities</h2><p>You are responsible for obtaining your export lawfully, protecting it, reviewing results before acting, and complying with applicable laws and the terms of third-party platforms. Do not use the service to harass, stalk, discriminate against, threaten or harm anyone.</p><h2>4. No automated account actions</h2><p>The service does not perform bulk following, unfollowing, messaging or other Instagram account actions. Any action you take after reviewing a list is your own decision and must be performed manually through the relevant service.</p><h2>5. Accuracy and availability</h2><p>Results depend on the files and export format you provide. Exports can be incomplete, delayed or structured differently. Results are snapshots, not live status. We do not guarantee uninterrupted availability, complete compatibility with every export version, or that every detected relationship is current.</p><h2>6. Intellectual property and third-party marks</h2><p>Instarekha's own branding and application materials are separate from third-party trademarks. Instagram and Meta are trademarks of their respective owners. Instarekha is not affiliated with or endorsed by Meta or Instagram.</p><h2>7. Disclaimer and limitation</h2><p>The service is provided on an “as is” and “as available” basis to the extent permitted by law. Do not rely on the output as the sole basis for important personal, commercial or legal decisions. Nothing in these terms excludes rights that cannot lawfully be excluded.</p><h2>8. Changes and contact</h2><p>We may update the service or these terms. Questions can be sent to <a href="mailto:khelkutumb@gmail.com">khelkutumb@gmail.com</a>.</p></>,
    "/disclaimer":<><h2>Independent service</h2><p>Instarekha is an independent tool and is not affiliated with, endorsed by, sponsored by or operated by Instagram or Meta.</p><h2>Snapshot results</h2><p>All results are calculated from the export files supplied by the user. They are not live Instagram data, and export omissions or delays may affect the result.</p><h2>No account actions</h2><p>Instarekha does not log into Instagram, scrape Instagram, or follow/unfollow accounts. Review results and take any action manually.</p><h2>No guarantee</h2><p>Export formats and availability may change. We make no guarantee that every Instagram export version or every relationship category will be supported.</p><h2>Contact</h2><p>Questions about this disclaimer can be sent to <a href="mailto:khelkutumb@gmail.com">khelkutumb@gmail.com</a>.</p></>,
  };
  return <main className="content-page"><nav className="breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">{title}</span></nav><span className="eyebrow eyebrow-soft">Instarekha guide</span><h1>{title}</h1><p className="content-lead">{description}</p>{adUnitByPath[path]&&<><PublicAdScripts/><AdUnit unit={adUnitByPath[path]}/><Smartlink/></>}<article className="prose-card">{content[path]??<p>This page is being prepared.</p>}{path==="/faq"&&<p>Have more questions? <Link to="/contact">Contact us</Link>.</p>}</article><Link className="button button-dark" to="/analyze">Analyze your data <ArrowRight size={16}/></Link></main>;
}

export default App;
