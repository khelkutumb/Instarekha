const SITEMAP = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n  <url><loc>https://instarekha.pages.dev/</loc></url>\n  <url><loc>https://instarekha.pages.dev/how-it-works/</loc></url>\n  <url><loc>https://instarekha.pages.dev/guides/download-instagram-data/</loc></url>\n  <url><loc>https://instarekha.pages.dev/guides/followers-vs-following/</loc></url>\n  <url><loc>https://instarekha.pages.dev/privacy-security/</loc></url>\n  <url><loc>https://instarekha.pages.dev/faq/</loc></url>\n  <url><loc>https://instarekha.pages.dev/about/</loc></url>\n  <url><loc>https://instarekha.pages.dev/contact/</loc></url>\n  <url><loc>https://instarekha.pages.dev/privacy-policy/</loc></url>\n  <url><loc>https://instarekha.pages.dev/terms/</loc></url>\n  <url><loc>https://instarekha.pages.dev/disclaimer/</loc></url>\n</urlset>\n";

export function onRequest({ request }) {
  const headers = new Headers({
    "Content-Type": "application/xml; charset=utf-8",
    "Cache-Control": "public, max-age=3600, s-maxage=3600",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "all"
  });

  return new Response(request.method === "HEAD" ? null : SITEMAP, {
    status: 200,
    headers
  });
}
