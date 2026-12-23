import { ViewTransition } from "react";

// One template for the whole app. A template remounts on every navigation (a layout doesn't), so React's
// <ViewTransition> sees the old page exit and the new one enter, and the browser animates the swap.
// A layout here would never fire enter/exit, because it persists across navigations.
export default function Template({ children }: { children: React.ReactNode }) {
  return <ViewTransition enter="page-in" exit="page-out" default="none">{children}</ViewTransition>;
}
