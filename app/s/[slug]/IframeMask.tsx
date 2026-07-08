"use client";

import { useState } from "react";

export default function IframeMask({ targetUrl }: { targetUrl: string }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="relative h-screen w-screen bg-black">
      {!loaded && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-bg">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-border border-t-accent" />
        </div>
      )}
      <iframe
        src={targetUrl}
        onLoad={() => setLoaded(true)}
        title="Masked content"
        className="h-full w-full border-0"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="no-referrer"
      />
    </div>
  );
}
