"use client";
import { useActionState } from "react";
import { postReview } from "@/lib/actions/shop";

export function ReviewForm({ productId }: { productId: number }) {
  const [state, action, pending] = useActionState(postReview, undefined);
  if (state?.ok) return <p className="form-ok" role="status">{state.ok}</p>;
  return (
    <form action={action} className="stack review-form">
      <input type="hidden" name="productId" value={productId} />
      <fieldset className="field">
        <legend className="label">Your rating</legend>
        <div className="rating-pick">
          {[5, 4, 3, 2, 1].map((n) => (
            <label key={n}><input type="radio" name="rating" value={n} required defaultChecked={n === 5} /> {n} ★</label>
          ))}
        </div>
        {state?.fields?.rating && <p className="err">{state.fields.rating[0]}</p>}
      </fieldset>
      <div className="field">
        <label htmlFor="review-body">Review</label>
        <textarea id="review-body" name="body" rows={3} required minLength={5} maxLength={1000} aria-describedby="review-hint" />
        <p id="review-hint" className="hint">Only buyers with a completed order for this item can post.</p>
        {state?.fields?.body && <p className="err">{state.fields.body[0]}</p>}
      </div>
      {state?.error && <p className="form-error" role="alert">{state.error}</p>}
      <div><button className="btn" disabled={pending}>{pending ? "Posting…" : "Post review"}</button></div>
    </form>
  );
}
