/**
 * Determines whether a target URL can be safely embedded in an iframe by
 * inspecting its response headers. Defaults to "blocked" (safe fallback)
 * if the check errors out or times out.
 */
export async function checkFramingBlocked(targetUrl: string): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    let res = await fetch(targetUrl, {
      method: "HEAD",
      redirect: "follow",
      signal: controller.signal,
    });

    // Some servers reject HEAD requests outright (405/501) — retry with GET.
    if (res.status === 405 || res.status === 501) {
      res = await fetch(targetUrl, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
      });
    }

    const xfo = res.headers.get("x-frame-options")?.toLowerCase() ?? "";
    if (xfo.includes("deny") || xfo.includes("sameorigin")) {
      return true;
    }

    const csp = res.headers.get("content-security-policy")?.toLowerCase() ?? "";
    const frameAncestorsMatch = csp.match(/frame-ancestors\s+([^;]+)/);
    if (frameAncestorsMatch) {
      const value = frameAncestorsMatch[1].trim();
      // 'none' or any specific origin list that isn't a wildcard blocks us.
      if (value !== "*") {
        return true;
      }
    }

    return false;
  } catch {
    // Timed out or network error — fail safe by treating it as blocked,
    // so the link still works (via redirect) instead of silently breaking.
    return true;
  } finally {
    clearTimeout(timeout);
  }
}
