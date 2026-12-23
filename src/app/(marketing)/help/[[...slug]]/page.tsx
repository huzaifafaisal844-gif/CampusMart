import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ARTICLES, TOPICS } from "../_content/articles";

// SSG: every help URL is generated at build time; anything else is a 404 without touching the server.
export const dynamicParams = false;

export function generateStaticParams() {
  return [
    { slug: [] },
    ...Object.keys(TOPICS).map((t) => ({ slug: [t] })),
    ...ARTICLES.map((a) => ({ slug: [a.topic, a.slug] })),
  ];
}

type Props = { params: Promise<{ slug?: string[] }> };

function resolve(slug: string[] = []) {
  const [topic, article] = slug;
  if (slug.length > 2 || (topic && !TOPICS[topic])) return null;
  if (article) {
    const a = ARTICLES.find((x) => x.topic === topic && x.slug === article);
    return a ? { kind: "article" as const, a } : null;
  }
  return { kind: "index" as const, topic };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = resolve((await params).slug);
  if (!r) return {};
  return { title: r.kind === "article" ? r.a.title : r.topic ? TOPICS[r.topic] : "Help centre" };
}

export default async function Help({ params }: Props) {
  const r = resolve((await params).slug);
  if (!r) notFound();

  return (
    <div className="wrap help">
      <aside>
        <p className="side-title"><Link href="/help">Help centre</Link></p>
        {Object.entries(TOPICS).map(([key, name]) => (
          <div key={key} className="help-topic">
            <Link href={`/help/${key}`} className="topic-name">{name}</Link>
            <ul>{ARTICLES.filter((a) => a.topic === key).map((a) => (
              <li key={a.slug}><Link href={`/help/${a.topic}/${a.slug}`} aria-current={r.kind === "article" && r.a === a ? "page" : undefined}>{a.title}</Link></li>
            ))}</ul>
          </div>
        ))}
      </aside>
      <article className="help-body">
        {r.kind === "article" ? (
          <>
            <p className="muted"><Link href={`/help/${r.a.topic}`}>{TOPICS[r.a.topic]}</Link></p>
            <h1>{r.a.title}</h1>
            {r.a.body.map((p, i) => <p key={i}>{p}</p>)}
          </>
        ) : (
          <>
            <h1>{r.topic ? TOPICS[r.topic] : "How can we help?"}</h1>
            <ul className="faq">
              {ARTICLES.filter((a) => !r.topic || a.topic === r.topic).map((a) => (
                <li key={a.slug}><Link href={`/help/${a.topic}/${a.slug}`}>{a.title}</Link></li>
              ))}
            </ul>
          </>
        )}
      </article>
    </div>
  );
}
