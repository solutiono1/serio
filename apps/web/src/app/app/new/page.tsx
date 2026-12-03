"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorNote } from "@/components/ui/ErrorNote";
import { api } from "@/lib/api";
import { formatCkb, sumShannons, toShannons } from "@/lib/money";
import { useSession } from "@/lib/useSession";

type Draft = { title: string; amount: string };

export default function NewProject() {
  const router = useRouter();
  const { session, ready } = useSession();
  const [title, setTitle] = useState("");
  const [workerHandle, setWorkerHandle] = useState("");
  const [currency, setCurrency] = useState<"CKB" | "RUSD">("CKB");
  const [milestones, setMilestones] = useState<Draft[]>([{ title: "", amount: "" }]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!ready || !session) return null;

  function update(idx: number, patch: Partial<Draft>) {
    setMilestones((rows) => rows.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  }

  let previewTotal = "0";
  try {
    previewTotal = sumShannons(
      milestones.filter((m) => m.amount.trim()).map((m) => toShannons(m.amount))
    );
  } catch {
    previewTotal = "0";
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (title.trim().length < 3) {
      setError("Give the project a title (3+ characters).");
      return;
    }

    let parsed: { title: string; amount: string }[];
    try {
      parsed = milestones.map((milestone, i) => {
        if (!milestone.title.trim()) throw new Error(`Milestone ${i + 1} needs a title.`);
        return { title: milestone.title.trim(), amount: toShannons(milestone.amount) };
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Check the milestone amounts.");
      return;
    }

    setSaving(true);
    try {
      const project = await api.createProject(session!.token, {
        title: title.trim(),
        workerHandle: workerHandle.trim() || undefined,
        currency,
        milestones: parsed,
      });
      router.push(`/app/deal/${project.id}`);
    } catch (err) {
      setSaving(false);
      setError(err instanceof Error ? err.message : "Could not create the project.");
    }
  }

  return (
    <>
      <div className="app-head">
        <h1>Start a deal</h1>
      </div>

      <div className="deal-room-grid">
        <form onSubmit={onSubmit} className="form-grid">
          <div className="field">
            <label htmlFor="title">Project title</label>
            <input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Landing page redesign"
            />
          </div>

          <div className="field">
            <label htmlFor="currency">Asset</label>
            <select
              id="currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as "CKB" | "RUSD")}
            >
              <option value="CKB">CKB — native</option>
              <option value="RUSD">RUSD — testnet stablecoin</option>
            </select>
            <span className="field-hint">
              The milestone amounts and the hold invoices are denominated in this asset.
            </span>
          </div>

          <div className="field">
            <label htmlFor="worker">Pay to</label>
            <input
              id="worker"
              value={workerHandle}
              onChange={(e) => setWorkerHandle(e.target.value)}
              placeholder="maya"
            />
            <span className="field-hint">
              Their Serio handle. Leave it blank to pay by claim link instead.
            </span>
          </div>

          <div style={{ marginTop: 8 }}>
            <span className="kicker" style={{ marginBottom: 12, display: "inline-flex" }}>
              Milestones
            </span>

            {milestones.map((milestone, idx) => (
              <div className="milestone-row" key={idx}>
                <span className="step-n" style={{ marginBottom: 0, paddingTop: 32 }}>
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div className="form-row cols-2">
                  <div className="field">
                    <label htmlFor={`m${idx}-title`}>Title</label>
                    <input
                      id={`m${idx}-title`}
                      value={milestone.title}
                      onChange={(e) => update(idx, { title: e.target.value })}
                      placeholder="Wireframes"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor={`m${idx}-amount`}>Amount ({currency})</label>
                    <input
                      id={`m${idx}-amount`}
                      inputMode="decimal"
                      value={milestone.amount}
                      onChange={(e) => update(idx, { amount: e.target.value })}
                      placeholder="4"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  className="milestone-remove"
                  onClick={() => setMilestones((rows) => rows.filter((_, i) => i !== idx))}
                  disabled={milestones.length === 1}
                  aria-label={`Remove milestone ${idx + 1}`}
                >
                  ×
                </button>
              </div>
            ))}

            <button
              type="button"
              className="raised secondary small"
              onClick={() => setMilestones((rows) => [...rows, { title: "", amount: "" }])}
              style={{ marginTop: 16 }}
            >
              <span className="raised-face">+ Add milestone</span>
            </button>
          </div>

          {error ? <ErrorNote>{error}</ErrorNote> : null}

          <div className="cta-pair">
            <button type="submit" className="raised" disabled={saving} aria-disabled={saving}>
              <span className="raised-face">{saving ? "Creating…" : "Create deal"}</span>
            </button>
          </div>
        </form>

        <aside className="receipt">
          <div className="receipt-top">
            <span>Deal total</span>
            <span>{currency}</span>
          </div>
          <div className="receipt-amount">{formatCkb(previewTotal)}</div>
          <div className="receipt-unit">across {milestones.length} milestone{milestones.length === 1 ? "" : "s"}</div>
          <div className="receipt-rows">
            <div>
              <dt>Funded</dt>
              <dd>Per milestone</dd>
            </div>
            <div>
              <dt>Held by</dt>
              <dd>The channel</dd>
            </div>
            <div>
              <dt>Routing fee</dt>
              <dd>0.1%</dd>
            </div>
          </div>
          <p style={{ fontSize: 13, color: "var(--muted)" }}>
            Creating the deal writes it down. Nothing moves until you fund a milestone, which opens a
            hold invoice on the worker&apos;s node.
          </p>
        </aside>
      </div>
    </>
  );
}
