// Proxies /api/* to the HTTP backend. Needed because an https page cannot call an http API directly,
// and Vercel rewrites cannot reach non-standard ports such as 8500.
const BACKEND = "http://150.241.246.34:8500";

export default async function handler(req, res) {
  try {
    const url = new URL(req.url, "http://localhost");
    const path = url.searchParams.get("path") || "";
    url.searchParams.delete("path");
    const qs = url.searchParams.toString();
    const target = `${BACKEND}/api/${path}${qs ? "?" + qs : ""}`;

    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;

    const headers = { ...req.headers };
    for (const h of ["host", "content-length", "connection"]) delete headers[h];

    const upstream = await fetch(target, {
      method: req.method,
      headers,
      body: ["GET", "HEAD"].includes(req.method) ? undefined : body,
      redirect: "manual",
    });

    res.statusCode = upstream.status;
    upstream.headers.forEach((value, key) => {
      if (!["content-encoding", "content-length", "transfer-encoding", "connection"].includes(key)) {
        res.setHeader(key, value);
      }
    });
    res.end(Buffer.from(await upstream.arrayBuffer()));
  } catch (err) {
    res.statusCode = 502;
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ message: "Proxy could not reach backend", detail: String(err) }));
  }
}
