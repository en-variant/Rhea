"use client";
import { ApprovedScopeChanges } from "@/components/brief/ApprovedScopeChanges";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { Logo } from "@/components/Logo";
import type { AuthUser } from "@/lib/auth";
import { freelancerGuestStorageKey } from "@/lib/freelancer-guest-storage";
import {
  inspectBrief,
  parseBriefLink,
  readImportedBrief,
  serializeImportedBrief,
  type ImportedBrief,
  PROJECT_STATUSES, PROJECT_STATUS_LABELS, type ProjectStatus,
} from "@/lib/freelancer";
import { receivedBriefArchive } from "@/lib/received-brief";
import type { ConversationRecord } from "@/lib/chat/schema";
import type { BriefSnapshotRecord } from "@/lib/snapshots/schema";
import { decodeBriefArchive } from "@/lib/share";
import { createExternalBrief, extractExternalBriefText } from "@/lib/external-brief";
import { parseBriefFile } from "@/lib/brief-document";
import { designScopeWarnings } from "@/lib/studio/scope-warnings";
import { ReadOnlyStudio } from "@/components/studio/ReadOnlyStudio";
import { VisualDirectionSection } from "@/components/studio/VisualDirectionSection";
import { FreelancerProfileCard } from "./FreelancerProfileCard";
import { CheckCircle2, FolderOpen, Inbox, Upload } from "lucide-react";
import { OptionContent } from "@/components/stage/OptionContent";
import { NotificationCenter } from '@/components/NotificationCenter';

import { EstimateStudio } from "./EstimateStudio";
import { estimateRows, monetaryTotal, moneyRange, linePriceText, type Estimate } from "@/lib/freelancer-estimate";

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
  projectTools = false,
}: {
  user: AuthUser;
  onLogout: () => Promise<void>;
  projectTools?: boolean;
}) {
  const { authFetch, setUser } = useAuth();
  const [profileUser, setProfileUser] = useState(user);
  const [workspaceSection, setWorkspaceSection] = useState<"projects"|"profile">("projects");
  const [projectFilter, setProjectFilter] = useState<"all" | "open" | ProjectStatus>("open");
  const [records, setRecords] = useState<ImportedBrief[]>([]);
  const [completionChecks, setCompletionChecks] = useState([false,false,false]);
  const [confirmCompletion, setConfirmCompletion] = useState(false);
  const [projectNotice, setProjectNotice] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const [receivedId, setReceivedId] = useState("");
  const [receivedConversationId, setReceivedConversationId] = useState("");
  const [receivedProjectId, setReceivedProjectId] = useState("");
  const [incoming, setIncoming] = useState<ConversationRecord[]>([]);
  const [incomingError, setIncomingError] = useState("");
  const [incomingLoading, setIncomingLoading] = useState(!user.guest);
  useEffect(() => {
    if (user.guest) return;
    let active = true;
    let inFlight = false;
    async function loadRequests() {
      if (inFlight) return;
      inFlight = true;
      try {
        const res = await authFetch("/api/conversations", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok || !Array.isArray(data.conversations)) throw new Error("Could not load incoming requests.");
        if (active) {
          setIncoming(data.conversations.filter((c: ConversationRecord) =>
            c.freelancerUserId === user.id && !c.blockedBy && (c.status === "requested" || c.status === "accepted")));
          setIncomingError("");
        }
      } catch { if (active) setIncomingError("Could not load incoming requests. Open Inbox or refresh to retry."); }
      finally { inFlight = false; if (active) setIncomingLoading(false); }
    }
    void loadRequests();
    const timer = window.setInterval(() => { if (!document.hidden) void loadRequests(); }, 15000);
    const onVisible = () => { if (!document.hidden) void loadRequests(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { active = false; window.clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [authFetch, user.id, user.guest]);
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const params = new URLSearchParams(window.location.hash.slice(1));
      const id = params.get("received");
      const conversationId = params.get("conversation");
      const projectId = params.get("project");
      if (id && /^snap_[a-zA-Z0-9-]{1,80}$/.test(id)) setReceivedId(id);
      if (conversationId && /^conv_[a-zA-Z0-9-]{1,80}$/.test(conversationId)) setReceivedConversationId(conversationId);
      if (projectId && /^project_[a-f\d-]{12,32}$/.test(projectId)) setReceivedProjectId(projectId);
    });
    return () => { cancelled = true; };
  }, []);
  const [externalText, setExternalText] = useState("");
  const [externalType, setExternalType] = useState<"website" | "branding">("website");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState<"all" | keyof typeof labels>("all");
  const [tab, setTab] = useState<"brief" | "estimate" | "design">("brief");
  const [savingEstimate, setSavingEstimate] = useState(false);
  const pending = useRef(false);
  const storageKey = freelancerGuestStorageKey(user.id);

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
    await saveImported(parsed);
  }

  async function saveImported(parsed: ReturnType<typeof parseBriefLink>, sourceSnapshotId?: string) {
    if (pending.current || loading) return;
    const existing = records.find(
      (record) => (!projectTools || !record.sourceConversationId) && record.encoded === parsed.encoded && (!sourceSnapshotId || !record.sourceSnapshotId || record.sourceSnapshotId === sourceSnapshotId),
    );
    if (existing) {
      if (sourceSnapshotId && existing.sourceSnapshotId !== sourceSnapshotId && !user.guest) {
        pending.current = true; setBusy(true);
        try {
          const linked = { ...existing, sourceSnapshotId };
          const payload = serializeImportedBrief(linked);
          const res = await authFetch("/api/briefs", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({id:linked.id,title:payload.title,state:payload.state}) });
          const data = await res.json();
          const record = readImportedBrief(data.brief);
          if (!res.ok || record?.sourceSnapshotId !== sourceSnapshotId) throw new Error(data.message || "Could not link this brief to the client.");
          setRecords(previous => previous.map(r => r.id === record.id ? record : r));
        } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not link this brief."); return; }
        finally { pending.current = false; setBusy(false); }
      }
      setSelected(existing.id);
      setProjectFilter((existing.status ?? "reviewing") === "completed" ? "completed" : "open");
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
        (() => {
          const first = parsed.state.text.trim().split(/\r?\n/)[0].trim();
          const text = first.replace(/\s+/g, " ");
          return text.length > 72 ? text.slice(0, 69).trimEnd() + "…" : text;
        })();
      const state = { kind: "freelancer-import-v1", encoded: parsed.encoded, ...(sourceSnapshotId ? { sourceSnapshotId } : {}) };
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
      setProjectFilter("open");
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

  async function importFile(file: File) {
    if (pending.current || loading) return;
    setError(""); setNotice("");
    pending.current = true; setBusy(true);
    let parsed: Awaited<ReturnType<typeof parseBriefFile>> | undefined;
    try { parsed = await parseBriefFile(file); }
    catch (error) { setError(error instanceof Error ? error.message : "Could not read brief."); }
    finally { pending.current = false; setBusy(false); }
    if (parsed) await saveImported(parsed);
  }

  async function importReceived(
    id = receivedId,
    conversationId = receivedConversationId,
    projectId = receivedProjectId,
  ) {
    if (user.guest || !id || pending.current || loading) return;
    setError(""); setNotice(""); pending.current = true; setBusy(true);
    if (conversationId && projectId) {
      try {
        const project = records.find((record) =>
          record.id === projectId &&
          record.sourceConversationId === conversationId &&
          record.sourceSnapshotId === id,
        );
        if (!project) throw new Error("The accepted project is not available in this freelancer account.");
        setSelected(project.id);
        setProjectFilter((project.status ?? "reviewing") === "completed" ? "completed" : "open");
        setFilter("all");
        setTab("brief");
        setNotice("Opened the accepted project.");
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not open the accepted project.");
      } finally {
        pending.current = false;
        setBusy(false);
      }
      return;
    }
    let parsed: ReturnType<typeof receivedBriefArchive> | undefined;
    try {
      const res = await authFetch("/api/snapshots/" + encodeURIComponent(id), { cache: "no-store" });
      const data = await res.json() as { snapshot?: BriefSnapshotRecord; message?: string };
      if (!res.ok || !data.snapshot) throw new Error(data.message || "You cannot access this brief.");
      parsed = receivedBriefArchive(data.snapshot.state);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not import the received brief.");
    } finally {
      pending.current = false; setBusy(false);
    }
    if (parsed) await saveImported(parsed, id);
  }

  async function readExternalFile(file: File) {
    if (pending.current || loading) return;
    setError(""); setNotice(""); pending.current = true; setBusy(true);
    try {setExternalText(await extractExternalBriefText(file));}
    catch (cause) {setError(cause instanceof Error ? cause.message : "Could not read this file.");}
    finally {pending.current = false; setBusy(false);}
  }

  async function analyzeExternal() {
    try {setError("");setNotice("");await saveImported(createExternalBrief(externalText,externalType));}
    catch(cause){setError(cause instanceof Error?cause.message:"Could not analyze request.");}
  }

  async function saveProfile(patch: Parameters<React.ComponentProps<typeof FreelancerProfileCard>["onSave"]>[0]) {
    const res = await authFetch("/api/auth/profile", { method: "PATCH", headers: {"Content-Type":"application/json"}, body: JSON.stringify(patch) });
    const data = await res.json();
    if (!res.ok || data.user?.id !== user.id || data.user?.role !== "freelancer") throw new Error(data.message || "Could not save profile.");

    const profile = patch.freelancerProfile;
    const directoryResponse = await authFetch("/api/freelancers/me", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName: patch.name,
        headline: profile.headline,
        bio: profile.bio,
        industries: ["Creative & Portfolio"],
        services: profile.skills.length ? ["Design"] : ["Full Website"],
        hourlyRate: patch.hourlyRate?.amount ?? null,
        currency: patch.hourlyRate?.currency ?? "INR",
        availability: profile.availability === "unavailable" ? "booked" : profile.availability,
        showInDirectory: profile.published === true,
        hoursPerPageOverride: null,
      }),
    });
    const directoryData = await directoryResponse.json().catch(() => ({}));
    if (!directoryResponse.ok || !directoryData.ok) {
      throw new Error(
        "Your account profile was saved, but the client directory could not be updated. Retry saving your profile.",
      );
    }

    setProfileUser(data.user);
    setUser?.(data.user);
  }

  const projectViews = useMemo(
    () =>
      records.map((record) => {
        const snapshot = decodeBriefArchive(record.encoded);
        return { record, snapshot, summary: inspectBrief(snapshot) };
      }),
    [records],
  );
  const linkedTools = projectTools && Boolean(receivedId || receivedConversationId || receivedProjectId);
  const currentProject = projectViews.find(({ record }) => linkedTools
    ? Boolean(receivedId && receivedConversationId && receivedProjectId) &&
      record.id === receivedProjectId &&
      record.sourceConversationId === receivedConversationId &&
      record.sourceSnapshotId === receivedId
    : record.id === selected && (!projectTools || !record.sourceConversationId));

  const current = currentProject?.record;
  const snapshot = currentProject?.snapshot;
  const view = currentProject?.summary;

  async function persistProject(changes: Partial<Pick<ImportedBrief, "estimate" | "status" | "completedAt">>) {
    if (!current || pending.current) throw new Error("Another save is in progress.");
    pending.current = true;
    setSavingEstimate(true);
    try {
      let updated = { ...current, ...changes };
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
        if (!stored || stored.id !== current.id || (changes.estimate && !stored.estimate) || (changes.status && stored.status !== changes.status) || (changes.completedAt && stored.completedAt !== changes.completedAt)) throw new Error("Could not verify saved project. Refresh to retry.");
        updated = stored;
      }
      setRecords(previous => [updated, ...previous.filter(r => r.id !== updated.id)]);
    } finally {
      pending.current = false;
      setSavingEstimate(false);
    }
  }

  async function saveEstimate(estimate: Estimate) { await persistProject({ estimate }); }
  const conversation = incoming.find(c => c.id === current?.sourceConversationId && c.status === "accepted");
  async function sendProposal(kind: "estimate" | "design") {
    if (!current || !conversation || user.guest) throw new Error("Open the accepted client request in the estimator first.");
    const res = await authFetch(`/api/conversations/${conversation.id}/attachments`, {
      method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({kind,projectId:current.id})
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.message || "Could not send proposal.");
  }
  async function changeStatus(status: ProjectStatus) {
    setError(""); setNotice(""); setProjectNotice("");
    if (status === "completed") { setConfirmCompletion(true); setCompletionChecks([false,false,false]); return; }
    try { await persistProject({ status, completedAt: undefined }); setProjectFilter("open"); setProjectNotice("Project status updated."); }
    catch (cause) { setProjectNotice(cause instanceof Error ? cause.message : "Could not update project status."); }
  }

  async function completeProject() {
    if (!completionChecks.every(Boolean) || !current || busy || savingEstimate) return;
    try {
      await persistProject({ status: "completed", completedAt: new Date().toISOString() });
      setConfirmCompletion(false); setSelected(null); setProjectFilter("open"); setTab("brief");
      setNotice("Project completed and archived. Find it under Completed projects.");
    } catch (cause) { setProjectNotice(cause instanceof Error ? cause.message : "Could not complete project."); }
  }
  function downloadFinalRecord(format: "json" | "txt") {
    if (!current || !snapshot || !view) return;
    const data = { title: current.title, completedAt: current.completedAt ?? null, clientBrief: snapshot, estimate: current.estimate ?? null, requirements: view.requirements.map(({topic,label,value,quote})=>({topic,label,value,quote})) };
    const estimate = current.estimate;
    const pricedRows = estimate ? estimateRows(view,snapshot,estimate).filter(row => row.confirmed && !row.category) : [];
    const estimateCurrency = estimate?.rate?.currency ?? estimate?.currency ?? "INR";
    const totals = estimate ? monetaryTotal(pricedRows,estimate.rate) : null;
    const summary = [
      current.title, "Completion recorded: " + (current.completedAt ?? "Not recorded"), "Freelancer-marked completion; not a signed agreement.",
      "", "ORIGINAL CLIENT REQUEST", snapshot.text, "", "REQUIREMENTS",
      ...view.requirements.map(item => item.topic + ": " + item.label + " — " + (item.value ?? item.question ?? "To be confirmed") + (item.quote ? " | Source: " + item.quote.text : "")),
      "", "CHANGES SINCE AGREEMENT", ...snapshot.changeRequests.map(change => change.title + " (" + change.status + "): " + change.description + " | " + change.impact),
      "", "ESTIMATE", ...(estimate && totals ? [
        totals.priced ? moneyRange(totals.amount,estimateCurrency) + " · saved estimate, not a quote; " + totals.unestimated.length + " unpriced decisions" : "No priced decisions saved.",
        ...(estimate.rate ? ["Hourly rate: " + estimate.rate.amount + " " + estimateCurrency + "/h"] : []),
        ...pricedRows.map(row => row.title + " — " + linePriceText(row,estimate.rate,estimateCurrency) + " (" + (row.pricing === "fixed" ? "fixed" : "hourly") + ", " + (row.reviewed ? "reviewed" : "draft") + ")")
      ] : ["No estimate saved."]),
      "", "The original structured brief, client prototype and freelancer design proposal are preserved in the separate JSON record."
    ].join("\n");
    const url = URL.createObjectURL(new Blob([format === "json" ? JSON.stringify(data,null,2) : summary], {type:format === "json" ? "application/json" : "text/plain;charset=utf-8"}));
    const a = document.createElement("a"); a.href=url; a.download="rhea-final-project-record." + format; a.click(); setTimeout(()=>URL.revokeObjectURL(url), 1000);
  }
  const designWarnings = snapshot?.v === 4 && snapshot.design ? designScopeWarnings(snapshot.design, snapshot.text, snapshot.answers, snapshot.briefEdits) : [];
  const visibleProjects = projectViews.filter(({record}) => (!projectTools || !record.sourceConversationId) && (projectFilter === "all" || (projectFilter === "open" ? record.status !== "completed" : (record.status ?? "reviewing") === projectFilter)));
  function chooseProjectFilter(next: typeof projectFilter) {
    setProjectFilter(next); setSelected(null); setConfirmCompletion(false); setProjectNotice("");
  }

  return (
    <div className={projectTools ? "min-w-0" : "min-h-dvh"}>
      {!projectTools && <header className="border-b border-forest/15 bg-cream/95">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4">
          <Link href="/" aria-label="Rhea home">
            <Logo variant="light" width={100} />
          </Link>
          <nav className="flex flex-wrap items-center gap-2 text-sm" aria-label="Freelancer navigation">
            <Link href="/freelancer" className={secondary}>Home</Link>
            <Link href="/freelancer/find-work" className={secondary}>Find work</Link>
            <Link href="/freelancer/projects" className={secondary}>Projects</Link>
            <Link href="/inbox" className={secondary}>Messages</Link>
            <Link href="/freelancer/proposals" className={secondary}>Proposals</Link>
            <button type="button" className={secondary} onClick={() => setWorkspaceSection('profile')}>Profile</button>
          </nav>
          <div className="flex items-center gap-3 text-sm">
            {!user.guest && <NotificationCenter />}
            <span>{profileUser.name}</span>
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
              {user.guest ? 'Exit guest mode' : 'Sign out'}
            </button>
          </div>
        </div>
      </header>}
      <main className={projectTools ? "mx-auto grid max-w-7xl gap-5 min-w-0" : "mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6"}>
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-coralInk">
            {projectTools ? "Projects / Brief tools" : "Freelancer / Workspace"}
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold">
            {projectTools ? (linkedTools ? "Project brief & tools" : "Imported briefs & estimates") : "Freelancer workspace"}
          </h1>
          <p className="mt-2 text-forestDeep/75">
            {projectTools ? "Review requirements, estimate effort and prepare a design proposal." : "Manage your profile, client briefs and project estimates."}
          </p>
          {projectTools && <Link href="/freelancer/projects" className={secondary + " mt-3 inline-flex"}>Back to projects</Link>}
        </div>
        {user.guest && (
          <p className="rounded-xl border border-gold/40 bg-gold/10 p-3 text-sm">
            Guest mode: briefs stay in this browser tab during your session.
            Sign in for account-backed storage.
          </p>
        )}
        {!projectTools && <>
        <nav className="flex flex-wrap gap-2 border-b border-forest/15 pb-3" aria-label="Freelancer navigation">
          <button type="button" aria-pressed={workspaceSection === "projects"} onClick={()=>setWorkspaceSection("projects")} className={workspaceSection === "projects"?btn:secondary}>Projects</button>
          {!user.guest && <Link href="/inbox" className={secondary}>Inbox</Link>}
          <button type="button" aria-pressed={workspaceSection === "profile"} onClick={()=>setWorkspaceSection("profile")} className={workspaceSection === "profile"?btn:secondary}>My profile</button>
        </nav>
        <div hidden={workspaceSection !== "profile"} className={workspaceSection === "profile"?"contents":"hidden"}>
          {!user.guest && <div className={surface}><p className="font-semibold">Freelancer directory</p><p className="mt-1 text-sm">Set your searchable services, industries and directory visibility separately from your professional portfolio.</p><Link href="/account" className="mt-2 inline-block text-sm font-semibold underline">Edit directory settings</Link></div>}
          <FreelancerProfileCard user={profileUser} onSave={saveProfile} completed={records.filter(record=>record.status==="completed").length}/>
        </div>
        </>}
        <div hidden={workspaceSection !== "projects"} className={workspaceSection === "projects"?"contents":"hidden"}>
        {!projectTools && <>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Project summary">
          {([{status:"reviewing", label:"Under review", Icon:Inbox}, {status:"active",label:"Active projects",Icon:FolderOpen}, {status:"completed",label:"Completed projects",Icon:CheckCircle2}] as const).map(({status,label,Icon}) => (
            <button type="button" key={status} aria-pressed={projectFilter === status} onClick={() => chooseProjectFilter(projectFilter === status ? "open" : status)} className={surface + " flex items-center gap-4 text-left " + (projectFilter === status ? "ring-2 ring-forest" : "")}>
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-forest/10 text-forest"><Icon size={21}/></span>
              <span><span className="block text-xs text-forestDeep/70">{label}</span><span className="font-display text-3xl font-semibold">{loading ? "–" : records.filter(record => (record.status ?? "reviewing") === status).length}</span></span>
            </button>
          ))}
        </div>
        {!user.guest && <section className={surface} aria-label="Incoming client requests">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-semibold">Incoming client requests</h2>
            <Link href="/inbox" className="text-sm font-semibold underline">Open inbox</Link>
          </div>
          {incomingLoading ? <p className="mt-2 text-sm">Loading requests…</p> : incomingError ? <p role="alert" className="mt-2 text-sm text-coralInk">{incomingError}</p> : !incoming.length ? <p className="mt-2 text-sm text-forestDeep/75">New briefs sent to you will appear here.</p> : <ul className="mt-3 grid gap-3">
            {incoming.map(request => <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-forest/15 bg-white/65 p-3">
              <div><p className="font-semibold">{request.clientName}</p><p className="text-xs text-forestDeep/75">{request.status === "requested" ? "New brief request" : "Accepted request"} · {new Date(request.createdAt).toLocaleDateString()}</p></div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/inbox/${request.id}`} className={secondary}>View request &amp; chat</Link>
                {request.status === "accepted" && request.projectId ? (
                  <button type="button" disabled={loading || busy || savingEstimate} onClick={() => void importReceived(request.snapshotId, request.id, request.projectId)} className={btn}>Open brief in estimator</button>
                ) : null}
              </div>
            </li>)}
          </ul>}
        </section>}
        </>}
        {!projectTools && receivedId && !user.guest && <section className={surface}>
          <h2 className="font-semibold">Received client brief</h2>
          <p className="mt-1 text-sm">Import the shared snapshot to review requirements, design and pricing.</p>
          <button type="button" className={btn + " mt-3"} disabled={loading || busy || savingEstimate} onClick={() => void importReceived()}>Import received brief</button>
        </section>}
        {!linkedTools && <form className={surface} onSubmit={importBrief}>
          <label htmlFor="freelancer-link" className="font-semibold">
            Import a client brief
          </label>
          <p className="mb-3 mt-1 text-sm text-forestDeep/70">
            Upload a Rhea-exported Word or JSON brief, or paste a share link. Imports are read-only snapshots.
          </p>
          <label className={secondary + " mb-3 flex cursor-pointer items-center justify-center gap-2 border-dashed bg-white/50"}>
            <Upload size={18} aria-hidden="true"/> Upload brief (.docx or .json)
            <input type="file" aria-label="Upload Rhea brief file" className="sr-only" accept=".docx,.json" disabled={loading || busy || savingEstimate} onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void importFile(file); }}/>
          </label>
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
          <details className="mt-4 border-t border-forest/15 pt-4">
            <summary className="cursor-pointer font-semibold text-sm">Client not using Rhea? Analyze their request</summary>
            <p className="mt-2 text-xs text-forestDeep/75">Upload an ordinary Word or text file, or paste the client&apos;s message. Review the extracted text before analyzing. For PDFs, copy the relevant text here.</p>
            <label className={secondary + " mt-3 inline-flex cursor-pointer items-center gap-2"}>
              <Upload size={16}/> Upload external document
              <input type="file" aria-label="Upload external client document" accept=".docx,.txt,.md" className="sr-only" disabled={loading||busy||savingEstimate} onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void readExternalFile(file);}}/>
            </label>
            <label className="mt-3 block text-sm font-medium">Project type
              <select className="ml-2 rounded-lg border border-forest/25 bg-white px-3 py-2" value={externalType} onChange={e=>setExternalType(e.target.value as "website"|"branding")}>
                <option value="website">Website</option><option value="branding">Branding</option>
              </select>
            </label>
            <label className="mt-3 block text-sm font-medium">Client request
              <textarea className="mt-1 w-full rounded-xl border border-forest/25 bg-white p-3" rows={5} value={externalText} onChange={e=>setExternalText(e.target.value)} placeholder="Paste the client's original requirements…"/>
            </label>
            <p className="text-xs text-forestDeep/70">{externalText.length} / 8,000 characters · Only text is analyzed; no client decisions are assumed.</p>
            <button type="button" className={btn+" mt-3"} disabled={busy||loading||savingEstimate||!externalText.trim()||externalText.length>8000} onClick={()=>void analyzeExternal()}>Analyze client request</button>
          </details>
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
        </form>}
        {linkedTools && error && <p role="alert" className="text-sm text-coralInk">{error}</p>}
        <div className={linkedTools ? "grid min-w-0 gap-5" : tab === "design" ? "grid min-w-0 gap-5 lg:grid-cols-[200px_minmax(0,1fr)]" : "grid min-w-0 gap-5 lg:grid-cols-[270px_minmax(0,1fr)]"}>
          {!linkedTools && <aside className={surface + " self-start"} aria-label="Imported project briefs">
            <h2 className="font-display text-xl font-semibold">
              {projectTools ? "Imported briefs" : "Your projects"}{" "}
              <span className="text-sm font-sans font-normal">
                ({visibleProjects.length})
              </span>
            </h2>
            {projectTools && <label className="mt-3 block text-sm">Filter imports
              <select className="mt-1 w-full rounded-lg border border-forest/25 bg-white p-2" value={projectFilter} onChange={e=>chooseProjectFilter(e.target.value as typeof projectFilter)}><option value="open">Open</option><option value="all">All</option><option value="completed">Completed</option></select>
            </label>}
            {loading ? (
              <p role="status" className="mt-4 text-sm">
                Loading projects…
              </p>
            ) : records.length === 0 ? (
              <p className="mt-4 text-sm text-forestDeep/70">
                No briefs yet. Upload a file or import a client link to get started.
              </p>
            ) : (
              <div className="mt-4 grid gap-2">
                {projectFilter !== "open" && <button type="button" className={secondary} onClick={() => chooseProjectFilter("open")}>Back to open projects</button>}
                {visibleProjects.length === 0 && <p className="text-sm">No projects in this status.</p>}
                {visibleProjects.map(({ record, summary }) => {
                  return (
                    <button
                      key={record.id}
                      type="button"
                      aria-pressed={selected === record.id}
                      disabled={savingEstimate || busy}
                      onClick={() => {
                        setSelected(record.id); setConfirmCompletion(false); setProjectNotice("");
                        setFilter("all");
                        setTab("brief");
                      }}
                      className={`rounded-xl border p-3 text-left ${selected === record.id ? "border-forest bg-forest/5" : "border-forest/15"}`}
                    >
                      <span className="block break-words text-sm font-semibold">
                        {record.title.length > 75 ? record.title.slice(0,72).trimEnd()+"…" : record.title}
                      </span>
                      <span className="mt-2 block text-xs text-forestDeep/70">
                        {PROJECT_STATUS_LABELS[record.status ?? "reviewing"]} · {summary.resolved}/{summary.total} confirmed ·{" "}
                        {summary.quoteReady
                          ? "Quote-ready"
                          : summary.blocking.length + " blockers"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>}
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
                  {current.title.length > 95 ? current.title.slice(0,92).trimEnd()+"…" : current.title}
                </h2>
                {!linkedTools && <>
                <label className="mt-3 flex flex-wrap items-center gap-2 text-sm font-medium">Project status
                  <select className="rounded-lg border border-forest/25 bg-white px-3 py-2" value={current.status ?? "reviewing"} disabled={busy || savingEstimate} onChange={e => void changeStatus(e.target.value as ProjectStatus)}>
                    {PROJECT_STATUSES.map(status => <option key={status} value={status}>{PROJECT_STATUS_LABELS[status]}</option>)}
                  </select>
                </label>
                {projectNotice && <p role="status" className="mt-2 text-sm">{projectNotice}</p>}
                {confirmCompletion && <div className="mt-4 rounded-xl border border-forest/25 bg-white/70 p-4" aria-label="Confirm project completion">
                  <h3 className="font-semibold">Complete and archive this project?</h3>
                  <p className="mt-1 text-sm">The record stays available in Completed projects and can be reopened. Save any draft estimate or design before continuing.</p>
                  {(!view.quoteReady || snapshot.changeRequests.some(change=>change.status==="proposed")) && <p className="mt-2 rounded-lg bg-gold/20 p-2 text-sm">Warning: the brief still contains open blockers or proposed changes. Only archive if they have been resolved outside this snapshot.</p>}
                  {["Agreed deliverables have been delivered", "Outstanding changes have been resolved", "Final handoff has been completed"].map((label,i)=><label key={label} className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" checked={completionChecks[i]} onChange={e=>setCompletionChecks(old=>old.map((v,j)=>j===i?e.target.checked:v))}/>{label}</label>)}
                  <div className="mt-4 flex flex-wrap gap-2"><button type="button" className={btn} disabled={!completionChecks.every(Boolean)||busy||savingEstimate} onClick={()=>void completeProject()}>Complete &amp; archive</button><button type="button" className={secondary} onClick={()=>setConfirmCompletion(false)}>Cancel</button></div>
                </div>}
                {current.status === "completed" && <div className="mt-4 rounded-xl bg-forest/10 p-4"><p className="font-semibold">Archived project</p><p className="text-sm">{current.completedAt ? "Completed " + new Date(current.completedAt).toLocaleDateString() : "Completion date not recorded."}</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" className={secondary} disabled={busy||savingEstimate} onClick={()=>void changeStatus("active")}>Reopen project</button><button type="button" className={secondary} onClick={()=>downloadFinalRecord("txt")}>Download summary</button><button type="button" className={secondary} onClick={()=>downloadFinalRecord("json")}>Download full record (.json)</button></div></div>}
                </>}
                {linkedTools && <div className="mt-3 flex flex-wrap gap-2"><Link href={`/inbox/${encodeURIComponent(receivedConversationId)}`} className={secondary}>Client chat</Link></div>}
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
                  className="mt-4 h-2 w-full overflow-hidden rounded-full accent-forest [&::-webkit-progress-bar]:bg-forest/10 [&::-webkit-progress-value]:bg-forest [&::-moz-progress-bar]:bg-forest"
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
                      View the read-only layout, styling and content attached to this brief. Stock reference photos are excluded from portable snapshots. Your separate design playground does not modify it.
                    </p>
                    {designWarnings.length > 0 && <div className="mt-3 rounded-lg border border-gold/50 bg-gold/15 p-3 text-sm"><p className="font-semibold">Prototype differences · not agreed scope</p><ul className="mt-1 list-disc pl-5">{designWarnings.map(warning=><li key={warning}>{warning}</li>)}</ul></div>}
                    {current.encoded.length <= 6000 && <a
                      href={"/b#" + new URLSearchParams({ d: current.encoded }).toString()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex rounded-lg border border-forest/25 px-3 py-2 text-sm font-semibold hover:bg-forest/5"
                    >
                      Open client design ↗
                    </a>}
                    <details className="mt-3" key={current.id}>
                      <summary className="cursor-pointer text-sm font-semibold">Preview design here</summary>
                      <VisualDirectionSection doc={snapshot.design} answers={snapshot.answers}/>
                      <ReadOnlyStudio doc={snapshot.design} answers={snapshot.answers}/>
                    </details>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2" aria-label="Project sections">
                <button type="button" aria-pressed={tab === "brief"} className={tab === "brief" ? btn : secondary} onClick={() => setTab("brief")}>Client decisions</button>
                <button type="button" aria-pressed={tab === "estimate"} className={tab === "estimate" ? btn : secondary} onClick={() => setTab("estimate")}>Project estimate</button>
                {snapshot.projectType === "website" && <button type="button" aria-pressed={tab === "design"} className={tab === "design" ? btn : secondary} onClick={() => setTab("design")}>Design playground</button>}
              </div>
              <div hidden={tab === "brief"}>
                <EstimateStudio section={tab === "design" ? "design" : "estimate"} key={current.id} snapshot={snapshot} view={view} saved={current.estimate} defaultRate={profileUser.hourlyRate ?? records.find(r => r.estimate?.rate)?.estimate?.rate} onSave={saveEstimate} delivery={conversation ? { clientName:conversation.clientName, conversationId:conversation.id, send:sendProposal } : undefined} disabled={savingEstimate || busy || current.status === "completed"} />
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
                            {item.value}
                          </p>
                        )}
                        {item.edited && <p className="mt-1 text-xs font-medium">Client-edited brief value</p>}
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
              {linkedTools && receivedProjectId && <><Link href={`/projects/${encodeURIComponent(receivedProjectId)}/scope`} className="inline-flex rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-cream">Scope Guard</Link><ApprovedScopeChanges projectId={receivedProjectId} /></>}
              {!linkedTools && snapshot.changeRequests.length > 0 && (
                <section className={surface}>
                  <h3 className="font-display text-xl font-semibold">Changes since agreement</h3>
                  <p className="mt-1 text-xs text-forestDeep/70">Recorded in the client’s imported snapshot. {linkedTools ? "Manage live changes using Scope Guard." : "Live approvals are not connected for external imports."}</p>
                  <div className="mt-3 divide-y divide-forest/10">
                    {snapshot.changeRequests.map(change => <article key={change.id} className="py-3">
                      <div className="flex flex-wrap items-center gap-2"><h4 className="font-semibold break-words">{change.title}</h4><span className="rounded-full bg-forest/10 px-2 py-1 text-xs capitalize">{change.status}</span></div>
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm">{change.description}</p>
                      {change.impact && <p className="mt-1 text-xs">Impact: {change.impact}</p>}
                      {change.clientAgreed && <p className="mt-1 text-xs">Client: {change.clientAgreed.name} · {change.clientAgreed.at}</p>}
                      {change.freelancerAgreed && <p className="mt-1 text-xs">Freelancer: {change.freelancerAgreed.name} · {change.freelancerAgreed.at}</p>}
                    </article>)}
                  </div>
                </section>
              )}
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
                        {snapshot.briefEdits[answer.topicId] === undefined ? answer.snapshot.optionTitle : snapshot.briefEdits[answer.topicId].trim() || "To be confirmed"}
                      </p>
                      <p className="text-xs text-forestDeep/70">
                        {snapshot.briefEdits[answer.topicId] === undefined ? "Client confirmed" : "Client-edited brief value"}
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
              <h2 className="font-display text-xl">{linkedTools ? (loading ? "Opening project…" : "Accepted brief unavailable") : "Select a brief"}</h2>
              <p className="mt-2 text-sm text-forestDeep/70">
                {linkedTools ? (loading ? "Loading the saved brief." : "Return to the accepted conversation or refresh to retry. No new project has been created.") : "Your client’s requirements will appear here."}
              </p>
            </div>
          )}
        </div>
        </div>
      </main>
    </div>
  );
}
