import dns from "node:dns/promises";
import net from "node:net";

/**
 * Blocks localhost, private ranges, and link-local (cloud metadata) addresses.
 * Checks BOTH the literal hostname string AND the resolved IP, to prevent
 * DNS-rebinding tricks where a public hostname resolves to a private IP.
 */

const BLOCKED_HOSTNAMES = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1"]);

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((p) => Number.isNaN(p))) return false;
  const [a, b] = parts;

  if (a === 10) return true; // 10.0.0.0/8
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 127) return true; // loopback range
  return false;
}

function isPrivateIPv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  return (
    lower === "::1" ||
    lower.startsWith("fc") || // fc00::/7 unique local
    lower.startsWith("fd") ||
    lower.startsWith("fe80") // link-local
  );
}

export interface SsrfCheckResult {
  safe: boolean;
  reason?: string;
}

export async function assertSafeTargetUrl(rawUrl: string): Promise<SsrfCheckResult> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { safe: false, reason: "Not a valid URL." };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { safe: false, reason: "Only http/https URLs are allowed." };
  }

  const hostname = parsed.hostname;

  if (BLOCKED_HOSTNAMES.has(hostname.toLowerCase())) {
    return { safe: false, reason: "Local/internal hosts are not allowed." };
  }

  // If the hostname is already a literal IP, check it directly.
  if (net.isIP(hostname)) {
    if (isPrivateIPv4(hostname) || isPrivateIPv6(hostname)) {
      return { safe: false, reason: "Private/internal IP addresses are not allowed." };
    }
    return { safe: true };
  }

  // Otherwise resolve DNS and check every returned address (A + AAAA).
  try {
    const results = await dns.lookup(hostname, { all: true });
    for (const { address } of results) {
      if (net.isIPv4(address) && isPrivateIPv4(address)) {
        return { safe: false, reason: "Target resolves to a private IP address." };
      }
      if (net.isIPv6(address) && isPrivateIPv6(address)) {
        return { safe: false, reason: "Target resolves to a private IP address." };
      }
    }
  } catch {
    return { safe: false, reason: "Could not resolve target hostname." };
  }

  return { safe: true };
}
