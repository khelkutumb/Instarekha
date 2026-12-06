import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const origin = "https://instarekha.pages.dev";
const source = await readFile("dist/index.html", "utf8");
const sitemap = await readFile("dist/sitemap.xml", "utf8");
const pages = {
  "/": { title: "Instarekha | Instagram Followers Analyzer", description: "Compare Instagram followers and following privately in your browser. No Instagram login or password required.", heading: "Understand your Instagram connections", body: "Instarekha helps you compare followers and following from your own Instagram data export. Review mutual followers, accounts that do not follow back and other relationship categories. Files are processed locally in your browser; this is an export snapshot, not live Instagram data." },
  "/how-it-works": { title: "Instarekha | How It Works", description: "Understand the local import, comparison and export process.", heading: "How it works", body: "Request your Instagram information from Accounts Center, download an export that includes followers and following, then select the ZIP archive or extracted files. Instarekha reads and compares the lists in your browser. You can search, select, copy and export results. The results reflect the export snapshot, not live account activity." },
  "/guides/download-instagram-data": { title: "Instarekha | How to Download Instagram Data", description: "A step-by-step guide to requesting the right export from Instagram Accounts Center.", heading: "Download your Instagram data", body: "Open Instagram, go to Accounts Center, choose Your information and permissions, then Download your information. Request an export that includes followers and following information. Choose JSON when available, download the archive and select it in Instarekha. Instagram may change the names or layout of these settings." },
  "/guides/followers-vs-following": { title: "Instarekha | Followers vs Following Explained", description: "Learn what each relationship category means and how the comparison works.", heading: "Followers vs following", body: "Followers are accounts listed as following you in the export. Following are accounts you follow. Mutual followers appear in both lists. Not following back are accounts in your following list but not your followers list. You do not follow back are accounts in your followers list but not your following list." },
  "/privacy-security": { title: "Instarekha | Privacy and Security", description: "Your Instagram export stays in your browser. We do not ask for your password.", heading: "Privacy and security", body: "Selected export files are read and processed locally in your browser. Instarekha does not ask for your Instagram password, connect to your account or scrape Instagram. Clear the current analysis with Reset and Delete Data. Only open external profile links when you choose to." },
  "/faq": { title: "Instarekha | Frequently Asked Questions", description: "Answers about exports, snapshots, accuracy and privacy.", heading: "Frequently asked questions", body: "Results are based on the export you uploaded, not live Instagram data. No Instagram login is required. Files are processed in your browser. Pending request categories appear only when supported files are present in the export. Instarekha does not automatically follow or unfollow accounts and is not affiliated with Meta or Instagram." },
  "/about": { title: "Instarekha | About", description: "A simple, privacy-first tool for understanding your Instagram connections.", heading: "About Instarekha", body: "Instarekha helps people understand their Instagram follower and following relationships using their own data export. It is designed around clarity, speed and privacy. The core analyzer works without an account and keeps imported data in the browser." },
  "/contact": { title: "Instarekha | Contact", description: "Get in touch with the Instarekha team.", heading: "Contact", body: "For questions, bug reports or feedback, contact khelkutumb@gmail.com. Describe the issue and your browser or device, but do not email your Instagram export, passwords or private follower lists." },
  "/privacy-policy": { title: "Instarekha | Privacy Policy", description: "How the website handles information and privacy.", heading: "Privacy policy", body: "The analyzer reads and processes selected Instagram export files locally in your browser. Follower records and relationship results are not sent to Instarekha servers for analysis. The website may collect limited technical analytics. Do not use a shared device for sensitive exports, and clear your analysis when finished." },
  "/terms": { title: "Instarekha | Terms and Conditions", description: "Terms for using Instarekha.", heading: "Terms and conditions", body: "Use Instarekha only with information you are authorized to access and where legally permitted. Results depend on the export supplied and may be incomplete or delayed. The service does not log into Instagram, scrape profiles or perform account actions. Review results before acting." },
  "/disclaimer": { title: "Instarekha | Disclaimer", description: "Important information about third-party services and export snapshots.", heading: "Disclaimer", body: "Instarekha is an independent tool and is not affiliated with Instagram or Meta. Results are calculated from user-supplied export files and are not live Instagram data. Export omissions, delays or format changes may affect the result. No guarantee is made that every export version will be supported." }
};
const escapeHtml = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
function setTag(html, regex, replacement) {
  return regex.test(html) ? html.replace(regex, replacement) : html.replace("</head>", replacement + "\n</head>");
}
const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/gu)].map(match => { const pathname = new URL(match[1]).pathname; return pathname === "/" ? "/" : pathname.replace(/\/+$/u, ""); });
if (!paths.length) throw new Error("Sitemap contains no URLs; refusing to prerender an empty site.");
for (const path of paths) {
  const page = pages[path];
  if (!page) throw new Error("Sitemap route has no public page metadata: " + path);
  const url = origin + (path === "/" ? "/" : path + "/");
  let html = source;
  html = html.replace(/<html lang="[^"]*"/u, '<html lang="en"');
  html = setTag(html, /<title>[\s\S]*?<\/title>/u, "<title>" + escapeHtml(page.title) + "</title>");
  html = setTag(html, /<meta name="description" content="[^"]*"\s*\/>/u, '<meta name="description" content="' + escapeHtml(page.description) + '" />');
  html = setTag(html, /<link rel="canonical" href="[^"]*"\s*\/>/u, '<link rel="canonical" href="' + escapeHtml(url) + '" />');
  html = setTag(html, /<meta property="og:title" content="[^"]*"\s*\/>/u, '<meta property="og:title" content="' + escapeHtml(page.title) + '" />');
  html = setTag(html, /<meta property="og:description" content="[^"]*"\s*\/>/u, '<meta property="og:description" content="' + escapeHtml(page.description) + '" />');
  html = setTag(html, /<meta name="robots" content="[^"]*"\s*\/>/u, '<meta name="robots" content="index,follow,max-image-preview:large" />');
  const structured = { "@context": "https://schema.org", "@type": path === "/" ? "WebSite" : "WebPage", name: path === "/" ? "Instarekha" : page.title, description: page.description, url, isPartOf: { "@type": "WebSite", name: "Instarekha", url: origin + "/" } };
  const fallback = '<main class="seo-prerender-fallback"><h1>' + escapeHtml(page.heading) + '</h1><p>' + escapeHtml(page.body) + '</p><nav aria-label="Explore Instarekha"><a href="/">Home</a> · <a href="/how-it-works">How it works</a> · <a href="/guides/download-instagram-data">Download guide</a> · <a href="/guides/followers-vs-following">Followers vs following</a> · <a href="/faq">FAQ</a> · <a href="/privacy-policy">Privacy</a></nav></main>';
  html = html.replace('id="root"></div>', 'id="root">' + fallback + '</div>');
  html = html.replace("</head>", '<script type="application/ld+json">' + JSON.stringify(structured) + "</script>\n</head>");
  const output = path === "/" ? "dist/index.html" : join("dist", path.replace(/^\/+|\/+$/gu, ""), "index.html");
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, html, "utf8");
}
console.log("Prerendered " + paths.length + " public Instarekha routes with route-specific metadata and crawlable content.");
