"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { session, roleLabel } from "@/lib/session";
import { useSession } from "@/lib/useSession";

const LINKS = [
  { href: "/app", label: "Dashboard" },
  { href: "/app/new", label: "New deal" },
  { href: "/app/swap", label: "Swap" },
  { href: "/app/payouts", label: "Payouts" },
  { href: "/app/income", label: "Income" },
];

export function AppTopBar() {
  const { session: current, ready } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  return (
    <header className="app-topbar">
      <div className="app-topbar-nav">
        <Link href="/" className="brand" style={{ fontSize: 18, marginRight: 8 }}>
          <span className="brand-mark" />
          serio
        </Link>
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={pathname === link.href ? "is-active" : ""}
          >
            {link.label}
          </Link>
        ))}
      </div>
      <div className="app-topbar-nav">
        <span className="status-pill">
          <span className="dot" />
          Testnet
        </span>
        {ready && current ? (
          <span className="app-identity">
            {current.user.handle} · {roleLabel(current.user.role)}
            <button
              onClick={() => {
                session.clear();
                router.push("/");
              }}
            >
              Sign out
            </button>
          </span>
        ) : null}
      </div>
    </header>
  );
}
