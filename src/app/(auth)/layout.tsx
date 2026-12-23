import Link from "next/link";
import { Logo } from "@/components/Logo";
import { StencilArt } from "@/components/StencilArt";

// Minimal, centred layout for login and register: no shop chrome, no distractions.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="auth">
      <div className="auth-art"><StencilArt seed="campusmart-auth" width={600} height={900} density={1} maxLines={70} /></div>
      <div className="auth-panel">
        <Link href="/" className="brand" rel="home"><Logo />CampusMart</Link>
        {children}
      </div>
    </main>
  );
}
