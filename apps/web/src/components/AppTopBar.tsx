"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { session, roleLabel } from "@/lib/session";
import { useSession } from "@/lib/useSession";
import { DashboardIcon, NewDealIcon, SwapIcon, PayoutsIcon, IncomeIcon } from "@/components/icons/NavIcons";

const LINKS = [
  { href: "/app", label: "Dashboard", Icon: DashboardIcon },
  { href: "/app/new", label: "New deal", Icon: NewDealIcon },
  { href: "/app/swap", label: "Swap", Icon: SwapIcon },
  { href: "/app/payouts", label: "Payouts", Icon: PayoutsIcon },
  { href: "/app/income", label: "Income", Icon: IncomeIcon },
];

export function AppTopBar() {
  const { session: current, ready } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  return (
    <aside className="app-sidebar">
      <Link href="/" className="brand app-sidebar-brand">
        <svg className="brand-mark" width="18" height="18" viewBox="0 0 100 100" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
          <rect x="15" y="10" width="70" height="13" fill="currentColor" />
          <rect x="15" y="23" width="13" height="31" fill="currentColor" />
          <rect x="72" y="46" width="13" height="31" fill="currentColor" />
          <rect x="15" y="77" width="70" height="13" fill="currentColor" />
        </svg>
        <span>serio</span>
      </Link>

      <nav className="app-sidebar-nav">
        {LINKS.map(({ href, label, Icon }) => (
          <Link key={href} href={href} className={pathname === href ? "is-active" : ""}>
            <Icon />
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <div className="app-sidebar-foot">
        <span className="status-pill">
          <span className="dot" />
          <span>Testnet</span>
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
    </aside>
  );
}
