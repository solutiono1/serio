"use client";

import { useEffect, useState } from "react";

export function ErrorNote({
  children,
  onRetry,
}: {
  children: React.ReactNode;
  onRetry?: () => void;
}) {
  return (
    <div className="error-note" role="alert">
      <span>{children}</span>
      {onRetry ? <button onClick={onRetry}>Retry</button> : null}
    </div>
  );
}

const DISMISSED_KEY = "serio.dismissed-notices.v1";

function readDismissed(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DISMISSED_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

/**
 * `id` + `dismissible` makes this a one-time tip: once the × is clicked, that id is remembered
 * in localStorage and the note never renders again on this device. Omit both for a note that
 * should always show (e.g. the deal room's per-deal preimage explanation).
 */
export function PendingNote({
  children,
  id,
  dismissible,
}: {
  children: React.ReactNode;
  id?: string;
  dismissible?: boolean;
}) {
  const [dismissed, setDismissed] = useState(() => (id ? readDismissed().includes(id) : false));

  useEffect(() => {
    if (id) setDismissed(readDismissed().includes(id));
  }, [id]);

  if (dismissible && id && dismissed) return null;

  return (
    <div className="pending-note" role="status">
      <span>{children}</span>
      {dismissible && id ? (
        <button
          type="button"
          className="pending-note-dismiss"
          aria-label="Dismiss"
          onClick={() => {
            const next = Array.from(new Set([...readDismissed(), id]));
            window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
            setDismissed(true);
          }}
        >
          ×
        </button>
      ) : null}
    </div>
  );
}
