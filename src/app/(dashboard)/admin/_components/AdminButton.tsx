"use client";
import { useTransition } from "react";

// Small client wrapper so a bound Server Action shows a pending state.
export function AdminButton({ action, label, variant = "" }: { action: () => Promise<void>; label: string; variant?: string }) {
  const [pending, start] = useTransition();
  return <button className={`btn btn-sm ${variant}`} disabled={pending} onClick={() => start(action)}>{pending ? "…" : label}</button>;
}
