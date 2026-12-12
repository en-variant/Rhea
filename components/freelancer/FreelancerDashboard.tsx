"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { Logo } from "@/components/Logo";
import type { AuthUser } from "@/lib/auth";
import {
  inspectBrief,
  parseBriefLink,
  readImportedBrief,
  serializeImportedBrief,
  type ImportedBrief,
} from "@/lib/freelancer";
import { decodeShareState } from "@/lib/share";
import { OptionContent } from "@/components/stage/OptionContent";

import { EstimateStudio } from "./EstimateStudio";
import type { Estimate } from "@/lib/freelancer-estimate";

const surface = "rounded-2xl border border-forest/15 bg-cream p-5 shadow-sm";
const btn =
  "rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-cream disabled:opacity-50";
const secondary =
  "rounded-xl border border-forest/25 px-4 py-2.5 text-sm font-medium hover:bg-forest/5";
const labels = {
  confirmed: "Confirmed",
  unclear: "Unclear",
  missing: "Missing",
};
const colors = {
  confirmed: "bg-forest/10 text-forestDeep",
  unclear: "bg-gold/25 text-forestDeep",
  missing: "bg-coral/15 text-coralInk",
};

export function FreelancerDashboard({
  user,
  onLogout,
}: {
  user: AuthUser;
  onLogout: () => Promise<void>;
}) {
  const { authFetch } = useAuth();
  const [records, setRecords] = useState<ImportedBrief[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState<"all" | keyof typeof labels>("all");
  const [tab, setTab] = useState<"brief" | "estimate" | "design">("brief");
  const [savingEstimate, setSavingEstimate] = useState(false);
  const pending = useRef(false);
  const storageKey = "rhea-freelancer-guest:" + user.id;

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        if (user.guest) {
          const raw: unknown = JSON.parse(
            sessionStorage.getItem(storageKey) || "[]",
          );
          if (active && Array.isArray(raw))
            setRecords(
              raw
                .map(readImportedBrief)
                .filter((r): r is ImportedBrief => r !== null),
            );
        } else {
          const res = await authFetch("/api/briefs", { cache: "no-store" });
          const data = await res.json();
          if (!res.ok || !Array.isArray(data.briefs))
            throw new Error(
              "Could not load your briefs. Please refresh to retry.",
            );
          if (active)
            setRecords(
              data.briefs
                .map(readImportedBrief)
                .filter(
                  (r: ImportedBrief | null): r is ImportedBrief => r !== null,
                ),
            );
        }
      } catch (cause) {
        if (active)
          setError(
            cause instanceof Error ? cause.message : "Could not load briefs.",
          );
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [authFetch, storageKey, user.guest]);

  async function importBrief(event: FormEvent) {
    event.preventDefault();
    if (pending.current || loading) return;
    setError("");
    setNotice("");
    let parsed: ReturnType<typeof parseBriefLink>;
    try {
      parsed = parseBriefLink(link);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Invalid link.");
      return;
    }
    const existing = records.find(
      (record) => record.encoded === parsed.encoded,
    );
    if (existing) {
      setSelected(existing.id);
      setFilter("all");
      setTab("brief");
      setLink("");
      setNotice("Already saved. Opened the existing brief.");
      return;
    }
    if (records.length >= 50) {
      setError("Your workspace can hold up to 50 briefs.");
      return;
    }
    pending.current = true;
    setBusy(true);
    try {
      const title =
        (parsed.state.projectType === "website"
          ? "Website · "
          : "Branding · ") +
        parsed.state.text.trim().replace(/\s+/g, " ").slice(0, 95);
      const state = { kind: "freelancer-import-v1", encoded: parsed.encoded };
      let saved: ImportedBrief | null;
      if (user.guest) {
        const record = {
          _id: crypto.randomUUID(),
          title,
          state,
          updatedAt: new Date().toISOString(),
        };
        saved = readImportedBrief(record);
        if (!saved) throw new Error("The brief could not be saved.");
        const raw = [
          record,
          ...records.map(serializeImportedBrief),
        ];
        sessionStorage.setItem(storageKey, JSON.stringify(raw));
      } else {
        const res = await authFetch("/api/briefs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, state }),
        });
        const data = await res.json();
        if (!res.ok)
          throw new Error(data.message || "The brief could not be saved.");
        saved = readImportedBrief(data.brief);
        if (!saved)
          throw new Error(
            "The saved brief could not be read. Refresh to retry.",
          );
      }
      setRecords((previous) => [saved!, ...previous]);
      setSelected(saved.id);
      setFilter("all");
      setTab("brief");
      setLink("");
      setNotice("Client brief imported.");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not import the brief.",
      );
    } finally {
      setBusy(false);
      pending.current = false;
    }
  }

  const projectViews = useMemo(
    () =>
      records.map((record) => {
        const snapshot = decodeShareState(record.encoded);
        return { record, snapshot, summary: inspectBrief(snapshot) };
      }),
    [records],
  );
  const currentProject = projectViews.find(
    (project) => project.record.id === selected,
  );
  const current = currentProject?.record;
  const snapshot = currentProject?.snapshot;
  const view = currentProject?.summary;

  async function saveEstimate(estimate: Estimate) {
    if (!current || pending.current) throw new Error("Another save is in progress.");
    pending.current = true;
    setSavingEstimate(true);
    try {
      let updated = { ...current, estimate };
      if (user.guest) {
        sessionStorage.setItem(storageKey, JSON.stringify([updated, ...records.filter(r => r.id !== updated.id)].map(serializeImportedBrief)));
      } else {
        const payload = serializeImportedBrief(updated);
        const res = await authFetch("/api/briefs", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: updated.id, title: payload.title, state: payload.state }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Could not save estimate.");
        const stored = readImportedBrief(data.brief);
        if (!stored?.estimate || stored.id !== current.id) throw new Error("Could not verify saved estimate. Refresh to retry.");
        updated = { ...stored, estimate: stored.estimate };
      }
      setRecords(previous => [updated, ...previous.filter(r => r.id !== updated.id)]);
    } finally {
      pending.current = false;
      setSavingEstimate(false);
    }
  }

  return (
    <div className="min-h-dvh">
      <header className="border-b border-forest/15 bg-cream/95">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4">
          <Link href="/">
            <Logo variant="light" width={100} />
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span>{user.name}</span>
            {!user.guest && (
              <Link href="/account" className={secondary}>
                Account
              </Link>
            )}
            <button
              type="button"
              className={secondary}
              onClick={() =>
                void onLogout().catch(() =>
                  setError("Could not sign out. Try again."),
                )
              }
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-coralInk">
            Freelancer / Workspace
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold">
            Project briefs
          </h1>
          <p className="mt-2 text-forestDeep/75">
            Review what your clients need before estimating the work.
          </p>
        </div>
        {user.guest && (
          <p className="rounded-xl border border-gold/40 bg-gold/10 p-3 text-sm">
            Guest mode: briefs stay in this browser tab during your session.
            Sign in for account-backed storage.
          </p>
        )}
        <form className={surface} onSubmit={importBrief}>
          <label htmlFor="freelancer-link" className="font-semibold">
            Import a client brief
          </label>
          <p className="mb-3 mt-1 text-sm text-forestDeep/70">
            Paste the share link your client copied from their Rhea brief.
            Import saves a snapshot, not a live connection.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="freelancer-link"
              className="min-w-0 flex-1 rounded-xl border border-forest/30 bg-white px-3 py-2.5 text-sm"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://…/b#d=…"
              maxLength={12000}
              required
            />
            <button className={btn} disabled={loading || busy || savingEstimate || !link.trim()}>
              {busy ? "Importing…" : "Import brief"}
            </button>
          </div>
          {error && (
            <p role="alert" className="mt-3 text-sm text-coralInk">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="mt-3 text-sm">
              {notice}
            </p>
          )}
        </form>
        <div className={tab === "design" ? "grid min-w-0 gap-5 lg:grid-cols-[200px_minmax(0,1fr)]" : "grid min-w-0 gap-5 lg:grid-cols-[270px_minmax(0,1fr)]"}>
          <aside className={surface + " self-start"} aria-label="Imported project briefs">
            <h2 className="font-display text-xl font-semibold">
              Your projects{" "}
              <span className="text-sm font-sans font-normal">
                ({records.length})
              </span>
            </h2>
            {loading ? (
              <p role="status" className="mt-4 text-sm">
                Loading projects…
              </p>
            ) : records.length === 0 ? (
              <p className="mt-4 text-sm text-forestDeep/70">
                No briefs yet. Import a client link to get started.
              </p>
            ) : (
              <div className="mt-4 grid gap-2">
                {projectViews.map(({ record, summary }) => {
                  return (
                    <button
                      key={record.id}
                      type="button"
                      aria-pressed={selected === record.id}
                      disabled={savingEstimate || busy}
                      onClick={() => {
                        setSelected(record.id);
                        setFilter("all");
                        setTab("brief");
                      }}
                      className={`rounded-xl border p-3 text-left ${selected === record.id ? "border-forest bg-forest/5" : "border-forest/15"}`}
                    >
                      <span className="block break-words text-sm font-semibold">
                        {record.title}
                      </span>
                      <span className="mt-2 block text-xs text-forestDeep/70">
                        {summary.resolved}/{summary.total} confirmed ·{" "}
                        {summary.quoteReady
                          ? "Quote-ready"
                          : summary.blocking.length + " blockers"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>
          {snapshot && view && current ? (
            <section
              className="min-w-0 space-y-5"
              aria-label="Selected project brief"
            >
              <div className={surface}>
                <p className="text-xs uppercase tracking-wide text-coralInk">
                  Client brief / Read-only snapshot
                </p>
                <h2 className="mt-2 break-words font-display text-2xl font-semibold">
                  {current?.title}
                </h2>
                <div className="mt-4 flex flex-wrap gap-3 text-sm">
                  <span className="rounded-full bg-forest/10 px-3 py-1.5">
                    {view.resolved} of {view.total} confirmed
                  </span>
                  <span
                    className={`rounded-full px-3 py-1.5 ${view.quoteReady ? colors.confirmed : colors.unclear}`}
                  >
                    {view.quoteReady
                      ? "Quote-ready"
                      : view.blocking.length + " blocking requirements open"}
                  </span>
                </div>
                <progress
                  aria-label="Requirements confirmed"
                  className="mt-4 w-full accent-forest"
                  max={Math.max(1, view.total)}
                  value={view.resolved}
                />
                <h3 className="mt-5 font-semibold">Original client request</h3>
                <blockquote className="mt-2 whitespace-pre-wrap break-words rounded-lg border-l-4 border-forest/40 bg-forest/5 p-4 text-sm">
                  {snapshot.text}
                </blockquote>
                {snapshot.v === 4 && snapshot.design && (
                  <div className="mt-4 rounded-xl border border-forest/15 bg-white/50 p-4">
                    <p className="font-semibold">Client’s shared design</p>
                    <p className="mt-1 text-sm text-forestDeep/75">
                      View the exact read-only Studio design attached to this brief. Your separate design playground does not modify it.
                    </p>
                    <a
                      href={"/b#" + new URLSearchParams({ d: current.encoded }).toString()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex rounded-lg border border-forest/25 px-3 py-2 text-sm font-semibold hover:bg-forest/5"
                    >
                      Open client design ↗
                    </a>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2" aria-label="Project sections">
                <button type="button" aria-pressed={tab === "brief"} className={tab === "brief" ? btn : secondary} onClick={() => setTab("brief")}>Client decisions</button>
                <button type="button" aria-pressed={tab === "estimate"} className={tab === "estimate" ? btn : secondary} onClick={() => setTab("estimate")}>Project estimate</button>
                {snapshot.projectType === "website" && <button type="button" aria-pressed={tab === "design"} className={tab === "design" ? btn : secondary} onClick={() => setTab("design")}>Design playground</button>}
              </div>
              <div hidden={tab === "brief"}>
                <EstimateStudio section={tab === "design" ? "design" : "estimate"} key={current.id} snapshot={snapshot} view={view} saved={current.estimate} defaultRate={records.find(r => r.estimate?.rate)?.estimate?.rate ?? user.hourlyRate} onSave={saveEstimate} disabled={savingEstimate || busy} />
              </div>
              <div hidden={tab !== "brief"} className="space-y-5">
              <section className={surface}>
                <h3 className="font-display text-xl font-semibold">
                  Requirements
                </h3>
                <div className="my-4 flex flex-wrap gap-2">
                  {(["all", "confirmed", "unclear", "missing"] as const).map(
                    (v) => (
                      <button
                        key={v}
                        type="button"
                        aria-pressed={filter === v}
                        className={`${secondary} ${filter === v ? "bg-forest/10" : ""}`}
                        onClick={() => setFilter(v)}
                      >
                        {v === "all" ? "All" : labels[v]}
                      </button>
                    ),
                  )}
                </div>
                <div className="divide-y divide-forest/10">
                  {view.requirements
                    .filter((item) => filter === "all" || item.label === filter)
                    .map((item) => (
                      <article className="py-4 first:pt-0" key={item.id}>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-semibold">{item.topic}</h4>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs ${colors[item.label]}`}
                          >
                            {labels[item.label]}
                          </span>
                          {item.blocksWork && item.label !== "confirmed" && (
                            <span className="text-xs font-semibold text-coralInk">
                              Blocks work
                            </span>
                          )}
                        </div>
                        {item.value && (
                          <p className="mt-2 break-words text-sm">
                            {snapshot.briefEdits[item.topicId] || item.value}
                          </p>
                        )}
                        {item.quote && (
                          <p className="mt-2 break-words text-xs text-forestDeep/70">
                            Original wording: “{item.quote.text}”
                          </p>
                        )}
                        {item.answer && (
                          <p className="mt-2 text-xs">
                            Client decision: {item.answer.value}
                          </p>
                        )}
                        {item.question && (
                          <p className="mt-2 text-sm">
                            Open question: {item.question}
                          </p>
                        )}
                        {item.option && item.topicDefinition && (
                          <details
                            className="mt-3 border border-forest/15 rounded-xl p-3"
                            data-preview-example=""
                          >
                            <summary className="cursor-pointer text-sm font-medium">
                              View exact selected option example
                            </summary>
                            <div className="mt-3">
                              <OptionContent
                                topic={item.topicDefinition}
                                options={[item.option]}
                                seenZoom
                                onZoomComplete={() => undefined}
                              />
                            </div>
                          </details>
                        )}
                      </article>
                    ))}
                </div>
                {view.requirements.filter(
                  (item) => filter === "all" || item.label === filter,
                ).length === 0 && (
                  <p className="text-sm text-forestDeep/70">
                    No requirements in this category.
                  </p>
                )}
              </section>
              {snapshot.aiAnswers.length > 0 && (
                <section className={surface}>
                  <h3 className="font-display text-xl font-semibold">
                    Additional client decisions
                  </h3>
                  {snapshot.aiAnswers.map((answer) => (
                    <div
                      key={answer.topicId}
                      className="mt-3 border-t border-forest/10 pt-3"
                    >
                      <p className="font-semibold">{answer.snapshot.topic}</p>
                      <p className="text-sm">{answer.snapshot.question}</p>
                      <p className="mt-1 break-words text-sm">
                        {answer.snapshot.optionTitle}
                      </p>
                      <p className="text-xs text-forestDeep/70">
                        Client confirmed
                        {snapshot.text.includes(answer.snapshot.quote) &&
                        answer.snapshot.quote.trim()
                          ? " · Original wording: “" +
                            answer.snapshot.quote +
                            "”"
                          : ""}
                      </p>
                    </div>
                  ))}
                </section>
              )}
              </div>
            </section>
          ) : (
            <div
              className={`${surface} grid min-h-48 place-content-center text-center`}
            >
              <h2 className="font-display text-xl">Select a brief</h2>
              <p className="mt-2 text-sm text-forestDeep/70">
                Your client&apos;s requirements will appear here.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
