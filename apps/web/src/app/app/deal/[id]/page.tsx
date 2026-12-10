"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { EscrowBadge } from "@/components/ui/EscrowBadge";
import { ErrorNote, PendingNote } from "@/components/ui/ErrorNote";
import { api, type ClaimCreated, type Escrow, type Milestone, type Project } from "@/lib/api";
import { formatCkb } from "@/lib/money";
import { useSession } from "@/lib/useSession";

const BUSY = ["paying", "releasing", "refunding"];

/** A hold invoice past its deadline can't be released — the HTLC itself times out on the
 * network. The milestone's own state stays "delivered" until something re-checks it, so this
 * is a display-only override: don't offer a button that will just hang on "Releasing…" forever. */
function isExpired(escrow: Escrow): boolean {
  return new Date(escrow.expiresAt).getTime() < Date.now();
}

export default function DealRoom() {
  const params = useParams<{ id: string }>();
  const { session, ready } = useSession();
  const [project, setProject] = useState<Project | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [claims, setClaims] = useState<Record<string, ClaimCreated>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const streams = useRef(new Map<string, () => void>());

  const load = useCallback(async () => {
    if (!session) return;
    setError(null);
    try {
      setProject(await api.getProject(session.token, params.id));
    } catch (err) {
      if (err && typeof err === "object" && "status" in err && err.status === 404) setNotFound(true);
      else setError(err instanceof Error ? err.message : "Could not load this deal.");
    }
  }, [session, params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  // Which escrows exist right now, stable across state-only updates. Using this (instead of
  // `project` itself) as the dependency is the whole fix below: `project` gets a new reference
  // on every stream message, so depending on it directly tore the connection down and reopened
  // it on every single update — a reconnect storm, not a live feed.
  const escrowIds = project
    ? project.milestones
        .map((m) => m.escrow?.id)
        .filter((id): id is string => Boolean(id))
        .join(",")
    : "";

  // Follow every in-flight escrow until it settles. The receiver invoice is the source of
  // truth (internal/api.md), so we take state from the stream, not from the action's reply.
  useEffect(() => {
    if (!project) return;
    const open = streams.current;
    for (const milestone of project.milestones) {
      const escrow = milestone.escrow;
      if (!escrow || open.has(escrow.id)) continue;
      if (["released", "refunded", "expired"].includes(escrow.state)) continue;
      open.set(
        escrow.id,
        api.subscribeEscrow(escrow.id, session!.token, (update) => {
          if (!update.state) return;
          setProject((current) =>
            current
              ? {
                  ...current,
                  milestones: current.milestones.map((m) =>
                    m.escrow?.id === escrow.id
                      ? { ...m, state: update.state!, escrow: { ...m.escrow, ...update } as Escrow }
                      : m
                  ),
                }
              : current
          );
        })
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [escrowIds]);

  // Close every open stream once, on unmount — not on every state update (see above).
  useEffect(() => {
    const open = streams.current;
    return () => {
      for (const close of open.values()) close();
      open.clear();
    };
  }, []);

  if (!ready || !session) return null;

  if (notFound) {
    return (
      <EmptyState
        title="Deal not found."
        body="It may belong to another account, or the id is wrong."
        ctaHref="/app"
        ctaLabel="Back to dashboard"
      />
    );
  }

  if (!project) {
    return <p className="field-hint">Loading…</p>;
  }

  const isClient = session.user.id === project.clientId;
  const isWorker = session.user.id === project.workerId;

  async function act(
    milestone: Milestone,
    action: (token: string, id: string) => Promise<unknown>,
    id: string
  ) {
    setBusyId(milestone.id);
    setError(null);
    try {
      await action(session!.token, id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That action failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function getClaimLink(milestone: Milestone, escrowId: string) {
    setBusyId(milestone.id);
    setError(null);
    try {
      const claim = await api.createClaim(session!.token, escrowId);
      setClaims((current) => ({ ...current, [milestone.id]: claim }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create a claim link.");
    } finally {
      setBusyId(null);
    }
  }

  async function copyClaimLink(milestoneId: string, token: string) {
    const url = `${window.location.origin}/claim/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(milestoneId);
      setTimeout(() => setCopiedId((id) => (id === milestoneId ? null : id)), 2000);
    } catch {
      window.prompt("Copy the claim link:", url);
    }
  }

  const released = project.milestones.find((m) => m.state === "released");

  return (
    <>
      <div className="app-head">
        <div>
          <span className="kicker" style={{ marginBottom: 10, display: "inline-flex" }}>
            {isClient ? "You are the client" : isWorker ? "You are the worker" : "Observer"} ·{" "}
            {new Date(project.createdAt).toLocaleDateString()}
          </span>
          <h1>{project.title}</h1>
        </div>
        <EscrowBadge state={project.milestones[0]?.state ?? "draft"} />
      </div>

      {error ? (
        <div style={{ marginBottom: 24 }}>
          <ErrorNote onRetry={() => void load()}>{error}</ErrorNote>
        </div>
      ) : null}

      <div className="deal-room-grid">
        <div>
          <span className="kicker" style={{ marginBottom: 16, display: "inline-flex" }}>
            Milestones
          </span>
          <ul className="timeline">
            {project.milestones.map((milestone) => {
              const escrow = milestone.escrow;
              const busy = busyId === milestone.id || BUSY.includes(milestone.state);
              return (
                <li key={milestone.id}>
                  <div>
                    <div style={{ fontSize: 15, marginBottom: 6 }}>
                      {String(milestone.idx + 1).padStart(2, "0")} · {milestone.title}
                    </div>
                    <div className="timeline-amount">{formatCkb(milestone.amount)} {project.currency}</div>

                    <div className="timeline-actions">
                      {isClient && milestone.state === "draft" ? (
                        <button
                          className="raised small"
                          disabled={busy}
                          aria-disabled={busy}
                          onClick={() => void act(milestone, api.fundMilestone, milestone.id)}
                        >
                          <span className="raised-face">{busy ? "Funding…" : "Fund"}</span>
                        </button>
                      ) : null}

                      {isClient && escrow && milestone.state === "funded" ? (
                        <button
                          className="raised small"
                          disabled={busy}
                          aria-disabled={busy}
                          onClick={() => void act(milestone, api.payEscrow, escrow.id)}
                        >
                          <span className="raised-face">{busy ? "Paying…" : "Pay invoice"}</span>
                        </button>
                      ) : null}

                      {isClient && escrow && milestone.state === "locked" && !project.workerId ? (
                        claims[milestone.id] ? (
                          <button
                            className="raised secondary small"
                            onClick={() => void copyClaimLink(milestone.id, claims[milestone.id].token)}
                          >
                            <span className="raised-face">
                              {copiedId === milestone.id ? "Copied!" : "Copy claim link"}
                            </span>
                          </button>
                        ) : (
                          <button
                            className="raised small"
                            disabled={busy}
                            aria-disabled={busy}
                            onClick={() => void getClaimLink(milestone, escrow.id)}
                          >
                            <span className="raised-face">{busy ? "Creating…" : "Get claim link"}</span>
                          </button>
                        )
                      ) : null}

                      {isWorker && escrow && milestone.state === "locked" ? (
                        <button
                          className="raised small"
                          disabled={busy}
                          aria-disabled={busy}
                          onClick={() => void act(milestone, api.deliverEscrow, escrow.id)}
                        >
                          <span className="raised-face">{busy ? "Marking…" : "Mark delivered"}</span>
                        </button>
                      ) : null}

                      {isClient && escrow && milestone.state === "delivered" && !isExpired(escrow) ? (
                        <>
                          <button
                            className="raised small"
                            disabled={busy}
                            aria-disabled={busy}
                            onClick={() => void act(milestone, api.approveEscrow, escrow.id)}
                          >
                            <span className="raised-face">{busy ? "Releasing…" : "Approve & pay"}</span>
                          </button>
                          <button
                            className="raised secondary small"
                            disabled={busy}
                            aria-disabled={busy}
                            onClick={() => void act(milestone, api.rejectEscrow, escrow.id)}
                          >
                            <span className="raised-face" style={{ color: "var(--danger)" }}>
                              Reject
                            </span>
                          </button>
                        </>
                      ) : null}

                      {escrow && milestone.state === "delivered" && isExpired(escrow) ? (
                        <span className="field-hint">
                          Invoice expired {new Date(escrow.expiresAt).toLocaleDateString()} —
                          approval can no longer settle it. Funds return on their own; if they
                          don&apos;t within a day, the escrow needs a manual refund.
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <EscrowBadge
                    state={
                      escrow && milestone.state === "delivered" && isExpired(escrow)
                        ? "expired"
                        : milestone.state
                    }
                  />
                </li>
              );
            })}
          </ul>

          <div style={{ marginTop: 20 }}>
            <PendingNote>
              Serio holds a sealed preimage and reveals it only on the client&apos;s approval. It
              cannot move these funds, and a timeout returns them without anyone&apos;s help.
            </PendingNote>
          </div>
        </div>

        <div className="receipt">
          <div className="receipt-top">
            <span>{released ? "Last receipt" : "Deal total"}</span>
            <span>{project.currency}</span>
          </div>
          <div className="receipt-amount">
            {formatCkb(released ? released.amount : project.totalAmount)}
          </div>
          <div className="receipt-unit">
            {released ? `milestone ${released.idx + 1} · released` : `${project.milestones.length} milestones`}
          </div>
          <div className="receipt-rows">
            <div>
              <dt>Status</dt>
              <dd>{project.status}</dd>
            </div>
            {released?.escrow?.releasedAt ? (
              <div>
                <dt>Released</dt>
                <dd>{new Date(released.escrow.releasedAt).toLocaleTimeString()}</dd>
              </div>
            ) : null}
            {released?.escrow?.paymentHash ? (
              <div>
                <dt>Payment hash</dt>
                <dd>
                  {released.escrow.paymentHash.slice(0, 6)}…{released.escrow.paymentHash.slice(-4)}
                </dd>
              </div>
            ) : null}
          </div>
          <div className="receipt-foot">
            <span>{released ? `Settled on CKB testnet · ${project.currency}` : "Nothing released yet"}</span>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 32 }}>
        <Link href="/app" className="back">
          ← all deals
        </Link>
      </div>
    </>
  );
}
