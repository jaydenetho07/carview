/**
 * SSRF guard for user-supplied URLs the server will fetch. Blocks
 * non-http(s) schemes and hosts that resolve to local/internal targets.
 * Hostname-based (no DNS resolution) — enough to stop the obvious attacks
 * of pointing the fetcher at localhost, link-local or private ranges.
 */

const BLOCKED_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "::1",
  "metadata.google.internal",
  "169.254.169.254",
]);

function isPrivateIpv4(host: string): boolean {
  const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true; // link-local
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

/**
 * Blocks IPv6 loopback/unspecified/mapped (::, ::1, ::ffff:*), link-local
 * (fe80::/10) and unique-local (fc00::/7). The WHATWG URL parser has already
 * compressed the address, so prefix checks are reliable here.
 */
function isPrivateIpv6(host: string): boolean {
  if (!host.includes(":")) return false;
  const h = host.toLowerCase();
  if (h.startsWith("::")) return true; // loopback, unspecified, ipv4-mapped
  if (/^fe[89ab]/.test(h)) return true; // link-local fe80::/10
  if (/^f[cd]/.test(h)) return true; // unique-local fc00::/7
  return false;
}

/** True when the URL is safe to fetch from the server. */
export function isPublicHttpUrl(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;

  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (BLOCKED_HOSTS.has(host)) return false;
  if (host.endsWith(".local") || host.endsWith(".internal")) return false;
  if (isPrivateIpv4(host)) return false;
  if (isPrivateIpv6(host)) return false;
  return true;
}
