"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { EscrowBadge } from "@/components/ui/EscrowBadge";
import { StatTile } from "@/components/ui/StatTile";
import { ErrorNote } from "@/components/ui/ErrorNote";
import { MilestoneIcon } from "@/components/icons";
import { api, type Project } from "@/lib/api";
import { formatCkb, sumShannons } from "@/lib/money";
import { useSession } from "@/lib/useSession";

/** The furthest-along milestone decides what the deal row reads as. */
const ORDER = [
  "draft",
  "funded",
  "paying",
  "locked",
  "delivered",
  "releasing",
  "released",
  "refunding",
  "refunded",
  "expired",
];

function dealState(project: Project): string {
  return project.milestones.reduce((furthest, milestone) => {
    return ORDER.indexOf(milestone.state) > ORDER.indexOf(furthest) ? milestone.state : furthest;
  }, "draft");
}

export default function AppHome() {
  const { session, ready } = useSession();
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!session) return;
    setError(null);
    try {
      setProjects(await api.listProjects(session.token));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your deals.");
    }
  }, [session]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!ready || !session) return null;

  const all = projects ?? [];
  const currencies = new Set(all.map((project) => project.currency));
  const unit = currencies.size === 1 ? all[0]?.currency ?? "CKB" : "mixed";
  const milestones = all.flatMap((p) => p.milestones);
  const locked = milestones.filter((m) => ["funded", "paying", "locked"].includes(m.state));
  const awaiting = milestones.filter((m) => m.state === "delivered");
  const released = milestones.filter((m) => ["releasing", "released"].includes(m.state));

  return (
    <>
      <div className="app-head">
        <h1>Your deals</h1>
        <Link href="/app/new" className="raised small">
          <span className="raised-face">Start a deal</span>
        </Link>
      </div>

      {error ? (
        <div style={{ marginBottom: 32 }}>
          <ErrorNote onRetry={() => void load()}>{error}</ErrorNote>
        </div>
      ) : null}

      <div className="stats">
        <StatTile
          label="Locked for you"
          value={projects ? formatCkb(sumShannons(locked.map((m) => m.amount))) : "—"}
          unit={unit}
        />
        <StatTile
          label="Awaiting approval"
          value={projects ? formatCkb(sumShannons(awaiting.map((m) => m.amount))) : "—"}
          unit={unit}
        />
        <StatTile
          label="Released"
          value={projects ? formatCkb(sumShannons(released.map((m) => m.amount))) : "—"}
          unit={unit}
        />
        <StatTile label="Active deals" value={projects ? String(all.length) : "—"} />
      </div>

      <div>
        <section className="section-head" style={{ marginBottom: 20 }}>
          <span className="kicker">Deals</span>
        </section>

        {!projects ? (
          <p className="field-hint">Loading…</p>
        ) : all.length === 0 ? (
          <EmptyState
            icon={MilestoneIcon}
            title="No deals yet."
            body="Create one and fund its first milestone — the money locks in the channel before any work starts."
            ctaHref="/app/new"
            ctaLabel="Start a deal"
          />
        ) : (
          <div className="ledger-table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Milestones</th>
                  <th>Total</th>
                  <th>State</th>
                </tr>
              </thead>
              <tbody>
                {all.map((project) => (
                  <tr key={project.id}>
                    <td>
                      <Link href={`/app/deal/${project.id}`}>{project.title}</Link>
                    </td>
                    <td className="num">{project.milestones.length}</td>
                    <td className="num">{formatCkb(project.totalAmount)} {project.currency}</td>
                    <td>
                      <EscrowBadge state={dealState(project)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
