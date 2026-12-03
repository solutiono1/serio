"use client";

import { useEffect, useState } from "react";
import { session, type Session } from "./session";

export function useSession(): { session: Session | null; ready: boolean } {
  const [value, setValue] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setValue(session.get());
    setReady(true);
    const onChange = () => setValue(session.get());
    window.addEventListener("serio:session", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener("serio:session", onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  return { session: value, ready };
}
