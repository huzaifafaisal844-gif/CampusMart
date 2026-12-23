"use client";
// Client: open/close state of the filter panel on phones. The form inside is a plain GET form.
import { useState } from "react";

export function FilterDrawer({ children, active }: { children: React.ReactNode; active: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`drawer ${open ? "open" : ""}`}>
      <button type="button" className="btn btn-ghost drawer-toggle" aria-expanded={open} aria-controls="filters" onClick={() => setOpen(!open)}>
        Filters{active ? ` (${active})` : ""}
      </button>
      <div id="filters" className="drawer-panel">{children}</div>
    </div>
  );
}
