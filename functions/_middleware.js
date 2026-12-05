export async function onRequest(context) {
  const response = await context.next();
  const pathname = new URL(context.request.url).pathname;

  if (pathname !== "/sitemap.xml" && pathname !== "/robots.txt") {
    return response;
  }

  const headers = new Headers(response.headers);
  if (pathname === "/sitemap.xml") {
    headers.set("Content-Type", "application/xml");
  } else {
    headers.set("Content-Type", "text/plain; charset=utf-8");
  }
  headers.set("X-Content-Type-Options", "nosniff");

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
