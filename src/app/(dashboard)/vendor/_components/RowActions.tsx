"use client";
// Client: two-step delete (no browser confirm dialog) and pending state for "Publish now".
import { useState, useTransition } from "react";
import { deleteProduct, publishNow } from "@/lib/actions/vendor";

export function RowActions({ id, title }: { id: number; title: string }) {
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<void>, done: string) => start(async () => {
    try { await fn(); setMsg(done); } catch (e) { setMsg((e as Error).message); }
  });
  return (
    <div className="row-actions">
      <button className="btn btn-sm" disabled={pending} onClick={() => run(() => publishNow(id), "Live now")}>Publish now</button>
      {confirm
        ? <button className="btn btn-sm btn-red" disabled={pending} onClick={() => run(() => deleteProduct(id), "Removed")} aria-label={`Confirm removing ${title}`}>Confirm remove</button>
        : <button className="btn btn-sm btn-ghost" onClick={() => setConfirm(true)} aria-label={`Remove ${title}`}>Remove</button>}
      <span role="status" className="small muted">{msg}</span>
    </div>
  );
}
