"use client";
import { useActionState } from "react";
import { updateOrderStatus } from "@/lib/actions/vendor";

const NEXT: Record<string, string[]> = { reserved: ["confirmed", "cancelled"], confirmed: ["completed", "cancelled"] };

export function OrderStatusForm({ orderId, status }: { orderId: number; status: string }) {
  const [state, action, pending] = useActionState(updateOrderStatus, undefined);
  const options = NEXT[status];
  if (!options) return <span className="muted small">No changes</span>;
  return (
    <form action={action} className="row-actions">
      <input type="hidden" name="orderId" value={orderId} />
      <label className="sr-only" htmlFor={`s-${orderId}`}>New status for order {orderId}</label>
      <select id={`s-${orderId}`} name="status" defaultValue={options[0]} className="mini-select">{options.map((o) => <option key={o}>{o}</option>)}</select>
      <button className="btn btn-sm" disabled={pending}>Update</button>
      {(state?.error || state?.ok) && <span role="status" className={state.error ? "form-error" : "form-ok"}>{state.error ?? state.ok}</span>}
    </form>
  );
}
