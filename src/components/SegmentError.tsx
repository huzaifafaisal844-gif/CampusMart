"use client";
import { useEffect } from "react";

// Shared body for every segment's error.tsx: a plain message and a working "Try again" (retry re-fetches the segment).
export default function SegmentError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="wrap empty" role="alert">
      <h1>Something went wrong here</h1>
      <p className="muted">The rest of the site still works. Try again{digest ? `, and if it keeps happening quote reference ${digest}` : ""}.</p>
      <button className="btn" onClick={() => retry()}>Try again</button>
    </div>
  );
}
