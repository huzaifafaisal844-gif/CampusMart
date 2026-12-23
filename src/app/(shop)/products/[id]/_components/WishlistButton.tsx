"use client";
// Client: toggles instantly (optimistic) and rolls back if the Server Action refuses.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleWishlist } from "@/lib/actions/shop";

export function WishlistButton({ productId }: { productId: number }) {
  const [saved, setSaved] = useState(false);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <div className="wish">
      <button type="button" className="btn btn-ghost" aria-pressed={saved} disabled={pending}
        onClick={() => start(async () => {
          setSaved(!saved);
          const r = await toggleWishlist(productId);
          if (r.login) return router.push(r.login);
          if (r.error) { setSaved(saved); setMsg(r.error); return; }
          setSaved(Boolean(r.saved)); setMsg(r.saved ? "Saved to your wishlist" : "Removed from your wishlist");
        })}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" /></svg>
        {saved ? "Saved" : "Save"}
      </button>
      <span className="sr-only" role="status">{msg}</span>
    </div>
  );
}
