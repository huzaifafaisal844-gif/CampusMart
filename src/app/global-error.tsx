"use client";
// Replaces the root layout when it fails, so it brings its own <html> and <body>.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#f2efe6", color: "#15171a", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <main style={{ maxWidth: 480, padding: 24 }}>
          <h1>CampusMart is having trouble</h1>
          <p>Please try again in a moment.</p>
          <button onClick={() => retry()} style={{ font: "inherit", padding: "10px 18px", background: "#15171a", color: "#f2efe6", border: 0, borderRadius: 6, cursor: "pointer" }}>Try again</button>
        </main>
      </body>
    </html>
  );
}
