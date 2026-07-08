"use client";

import { useState } from "react";
import toast from "react-hot-toast";

interface LinkRow {
  id: string;
  slug: string;
  targetUrl: string;
  framingBlocked: boolean;
  clicks: number;
  createdAt: string;
  shortUrl: string;
}

export default function DashboardClient({ initialLinks }: { initialLinks: LinkRow[] }) {
  const [links, setLinks] = useState<LinkRow[]>(initialLinks);
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    try {
      const res = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUrl: url.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error ?? "Something went wrong.");
        return;
      }

      const newRow: LinkRow = {
        id: data.id,
        slug: data.slug,
        targetUrl: url.trim(),
        framingBlocked: data.framingBlocked,
        clicks: 0,
        createdAt: new Date().toISOString(),
        shortUrl: data.shortUrl,
      };

      setLinks((prev) => [newRow, ...prev]);
      setUrl("");

      if (data.framingBlocked) {
        toast(
          "This site blocks embedding — the link will redirect normally instead of masking the URL.",
          { icon: "⚠️", duration: 6000 }
        );
      } else {
        toast.success("Masked link created!");
      }
    } catch {
      toast.error("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    const prev = links;
    setLinks((cur) => cur.filter((l) => l.id !== id));

    const res = await fetch(`/api/links/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setLinks(prev); // revert on failure
      toast.error("Could not delete link.");
    } else {
      toast.success("Link deleted.");
    }
  }

  function handleCopy(shortUrl: string) {
    navigator.clipboard.writeText(shortUrl);
    toast.success("Copied to clipboard!");
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit}
        className="flex gap-3 rounded-xl border border-border bg-panel p-4"
      >
        <input
          type="url"
          required
          placeholder="https://your-project.lovable.app/"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="flex-1 rounded-lg border border-border bg-bg px-4 py-2.5 font-mono text-sm text-neutral-200 placeholder:text-neutral-600 focus:border-accent focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-accent px-5 py-2.5 font-medium text-white transition hover:bg-accentSoft disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Checking..." : "Mask it"}
        </button>
      </form>

      {links.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-16 text-center text-neutral-500">
          No links yet — paste a URL above to create your first masked link.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-panel text-neutral-400">
              <tr>
                <th className="px-4 py-3 font-medium">Short link</th>
                <th className="px-4 py-3 font-medium">Target</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Clicks</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {links.map((link) => (
                <tr key={link.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-mono text-accentSoft">
                    /s/{link.slug}
                  </td>
                  <td
                    className="max-w-[200px] truncate px-4 py-3 font-mono text-neutral-400"
                    title={link.targetUrl}
                  >
                    {link.targetUrl}
                  </td>
                  <td className="px-4 py-3">
                    {link.framingBlocked ? (
                      <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-400">
                        Redirect only
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-400">
                        Masked
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-neutral-400">{link.clicks}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-3">
                      <button
                        onClick={() => handleCopy(link.shortUrl)}
                        className="text-neutral-400 hover:text-white"
                        title="Copy short URL"
                      >
                        Copy
                      </button>
                      <button
                        onClick={() => handleDelete(link.id)}
                        className="text-neutral-400 hover:text-red-400"
                        title="Delete link"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
