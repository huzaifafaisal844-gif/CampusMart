"use client";
// Client: field errors, pending state and the two submit intents (save / publish now).
import { useActionState } from "react";
import { saveProduct } from "@/lib/actions/vendor";
import { validateImages } from "@/lib/validation";

type Cat = { id: number; path: string; name: string };
type Initial = { id?: number; title: string; description: string; price: number; stock: number; categoryId?: number; status: "draft" | "published"; images: string[] };

export function ProductForm({ categories, initial }: { categories: Cat[]; initial: Initial }) {
  const [state, action, pending] = useActionState(saveProduct, undefined);
  const err = (k: string) => state?.fields?.[k]?.[0];
  return (
    <form action={action} className="stack product-form">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <div className="field"><label htmlFor="title">Title</label><input id="title" name="title" required minLength={3} maxLength={120} defaultValue={initial.title} />{err("title") && <p className="err">{err("title")}</p>}</div>
      <div className="field"><label htmlFor="description">Description</label><textarea id="description" name="description" rows={4} maxLength={2000} defaultValue={initial.description} /></div>
      <div className="price-pair">
        <div className="field"><label htmlFor="price">Price (Rs)</label><input id="price" name="price" type="number" min={0} step={1} required defaultValue={initial.price} inputMode="numeric" />{err("price") && <p className="err">{err("price")}</p>}</div>
        <div className="field"><label htmlFor="stock">Stock</label><input id="stock" name="stock" type="number" min={0} step={1} required defaultValue={initial.stock} inputMode="numeric" />{err("stock") && <p className="err">{err("stock")}</p>}</div>
      </div>
      <div className="field">
        <label htmlFor="categoryId">Category</label>
        <select id="categoryId" name="categoryId" required defaultValue={initial.categoryId ?? ""}>
          <option value="" disabled>Choose a category</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.path.replace(/\//g, " › ")}</option>)}
        </select>
        {err("categoryId") && <p className="err">{err("categoryId")}</p>}
      </div>
      <div className="field">
        <label htmlFor="status">Visibility</label>
        <select id="status" name="status" defaultValue={initial.status}><option value="published">Published</option><option value="draft">Draft (hidden)</option></select>
      </div>
      <div className="field">
        <label htmlFor="images">Photos</label>
        <input id="images" name="images" type="file" accept="image/jpeg,image/png,image/webp" multiple aria-describedby="images-hint"
          // Same checks as the server, run before upload: an over-size post would be cut off by the host before the action can answer.
          onChange={(e) => e.currentTarget.setCustomValidity(validateImages([...(e.currentTarget.files ?? [])]) ?? "")} />
        <p className="hint" id="images-hint">Up to 5 in total, JPG, PNG or WebP, under 2 MB each and 4 MB together. {initial.images.length ? `${initial.images.length} already added.` : ""}</p>
        {err("images") && <p className="err">{err("images")}</p>}
      </div>
      {state?.error && <p className="form-error" role="alert">{state.error}</p>}
      <div className="row-actions">
        <button className="btn" name="intent" value="save" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
        <button className="btn btn-red" name="intent" value="publish-now" disabled={pending}>Save and publish now</button>
      </div>
      <p className="hint">Save updates the public pages within a minute. Publish now updates them immediately.</p>
    </form>
  );
}
