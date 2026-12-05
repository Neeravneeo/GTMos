import ipaddr from "ipaddr.js";
import { resolve4 } from "node:dns/promises";

const maxBytes = 64 * 1024;
type Page = { status: number; headers: Headers; text: string };

function destination(raw: string, base?: URL) {
  const url = new URL(raw, base);
  if (
    url.protocol !== "https:" ||
    url.port ||
    url.username ||
    url.password ||
    !/^[a-z0-9.-]+\.[a-z]{2,63}$/.test(url.hostname) ||
    /(^|\.)(localhost|local|internal|test|invalid|onion)$/.test(url.hostname)
  )
    throw new Error("destination_denied");
  url.hash = "";
  return url;
}

// Connect to the validated IPv4 address. TLS still verifies the original hostname.
async function readPage(
  url: URL,
  ip: string,
  signal: AbortSignal,
): Promise<Page> {
  const { connect } = await import("cloudflare:sockets");
  signal.throwIfAborted();
  let socket = connect(
    { hostname: ip, port: 443 },
    { secureTransport: "starttls", allowHalfOpen: false },
  );
  const close = () => {
    void socket.close().catch(() => {});
  };
  signal.addEventListener("abort", close, { once: true });
  try {
    await socket.opened;
    socket = socket.startTls({ expectedServerHostname: url.hostname });
    await socket.opened;
    const writer = socket.writable.getWriter();
    await writer.write(
      new TextEncoder().encode(
        `GET ${url.pathname}${url.search} HTTP/1.0\r\nHost: ${url.hostname}\r\nAccept: text/plain, text/html\r\nAccept-Encoding: identity\r\nConnection: close\r\n\r\n`,
      ),
    );
    writer.releaseLock();
    const reader = socket.readable.getReader();
    const bytes = new Uint8Array(maxBytes);
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.byteLength > maxBytes)
        throw new Error("source_too_large");
      bytes.set(value, size);
      size += value.byteLength;
    }
    signal.throwIfAborted();
    const raw = new TextDecoder().decode(bytes.subarray(0, size));
    const end = raw.indexOf("\r\n\r\n");
    if (end < 0 || end > 8192) throw new Error("invalid_response");
    const [line, ...lines] = raw.slice(0, end).split("\r\n");
    const status = /^HTTP\/1\.[01] (\d{3})(?: |$)/.exec(line);
    if (!status) throw new Error("invalid_response");
    const headers = new Headers();
    for (const line of lines) {
      const at = line.indexOf(":");
      if (at < 1) throw new Error("invalid_response");
      headers.append(line.slice(0, at), line.slice(at + 1).trim());
    }
    if (
      headers.has("transfer-encoding") ||
      (headers.get("content-encoding") ?? "identity") !== "identity"
    )
      throw new Error("unsupported_encoding");
    const body = raw.slice(end + 4);
    if (
      headers.has("content-length") &&
      Number(headers.get("content-length")) !==
        size - new TextEncoder().encode(raw.slice(0, end + 4)).length
    )
      throw new Error("invalid_response");
    return { status: Number(status[1]), headers, text: body };
  } finally {
    signal.removeEventListener("abort", close);
    close();
  }
}

export async function retrieveSource(
  raw: string,
  signal: AbortSignal,
  resolve: (hostname: string) => Promise<string[]> = resolve4,
  read = readPage,
) {
  let url = destination(raw);
  for (let hop = 0; hop <= 3; hop++) {
    signal.throwIfAborted();
    const addresses = await resolve(url.hostname);
    signal.throwIfAborted();
    if (
      !addresses.length ||
      addresses.some(
        (ip) =>
          !ipaddr.IPv4.isValid(ip) || ipaddr.parse(ip).range() !== "unicast",
      )
    )
      throw new Error("destination_denied");
    const page = await read(url, addresses[0], signal);
    if ([301, 302, 303, 307, 308].includes(page.status)) {
      const location = page.headers.get("location");
      if (!location || hop === 3) throw new Error("redirect_limit");
      url = destination(location, url);
      continue;
    }
    if (page.status !== 200) throw new Error("source_unavailable");
    const type = page.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .toLowerCase();
    let text = page.text;
    if (type === "text/html") {
      const chunks: string[] = [];
      await new HTMLRewriter()
        .on("script, style, template, noscript", {
          element(el) {
            el.remove();
          },
        })
        .transform(new Response(text))
        .text()
        .then(async (html) => {
          await new HTMLRewriter()
            .onDocument({
              text(t) {
                chunks.push(t.text);
              },
            })
            .transform(new Response(html))
            .text();
        });
      text = chunks.join(" ");
    } else if (type !== "text/plain") throw new Error("unsupported_type");
    const excerpt = text.replace(/\s+/g, " ").trim().slice(0, 2000);
    if (!excerpt) throw new Error("empty_source");
    return { final_url: url.href, excerpt };
  }
  throw new Error("redirect_limit");
}
