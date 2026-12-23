import { NavLink } from "@/components/NavLink";
import { logout } from "@/lib/actions/auth";

export function AreaNav({ title, who, links }: { title: string; who: string; links: [href: string, label: string, exact?: boolean][] }) {
  return (
    <aside className="side">
      <p style={{ fontWeight: 760, fontSize: "1.15rem" }}>{title}</p>
      <p className="muted small">{who}</p>
      <nav aria-label={title}>
        <ul>{links.map(([href, label, exact]) => <li key={href}><NavLink href={href} exact={exact}>{label}</NavLink></li>)}</ul>
      </nav>
      <form action={logout} style={{ marginTop: "1rem" }}><button className="btn btn-ghost btn-sm">Log out</button></form>
    </aside>
  );
}

export function StatusPill({ s }: { s: string }) {
  return <span className={`status ${s}`}>{s}</span>;
}
