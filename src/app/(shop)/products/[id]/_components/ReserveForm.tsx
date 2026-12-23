"use client";
// Client: quantity picker state and the pending/error state of the reserve Server Action.
import { useActionState, useState } from "react";
import { reserveAction } from "@/lib/actions/shop";

export function ReserveForm({ productId }: { productId: number }) {
  const [state, action, pending] = useActionState(reserveAction, undefined);
  const [qty, setQty] = useState(1);
  return (
    <form action={action} className="reserve">
      <input type="hidden" name="productId" value={productId} />
      <div className="qty" role="group" aria-label="Quantity">
        <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="One fewer" disabled={qty <= 1}>−</button>
        <input name="quantity" type="number" inputMode="numeric" min={1} max={5} value={qty} aria-label="Quantity"
          onChange={(e) => setQty(Math.min(5, Math.max(1, Number(e.target.value) || 1)))} />
        <button type="button" onClick={() => setQty((q) => Math.min(5, q + 1))} aria-label="One more" disabled={qty >= 5}>+</button>
      </div>
      <button className="btn btn-red" disabled={pending}>{pending ? "Reserving…" : "Reserve"}</button>
      {state?.error && <p className="form-error" role="alert">{state.error}</p>}
    </form>
  );
}
