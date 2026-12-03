"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AppTopBar } from "@/components/AppTopBar";
import { useSession } from "@/lib/useSession";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { session, ready } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (ready && !session) router.replace("/start");
  }, [ready, session, router]);

  if (!ready || !session) return null;

  return (
    <>
      <AppTopBar />
      <main className="shell app-shell">{children}</main>
    </>
  );
}
