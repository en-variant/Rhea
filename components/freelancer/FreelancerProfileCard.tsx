"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Camera, Eye, Pencil, Plus, Trash2, UserRound } from "lucide-react";
import type { AuthUser, Currency, FreelancerProfile, PortfolioProject } from "@/lib/auth/types";
import { ALLOWED_CURRENCIES } from "@/lib/auth/types";
import { FreelancerProfileSchema } from "@/lib/auth/schemas";
import { freelancerProfilePreview } from "@/lib/freelancer-profile";
import { ClientProfileView } from "./ClientProfileView";

const field = "mt-1 w-full rounded-xl border border-forest/25 bg-white px-3 py-2.5 text-sm";
const button = "rounded-xl border border-forest/25 px-4 py-2.5 text-sm font-semibold hover:bg-forest/5";
const primary = "rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-cream disabled:opacity-50";
const blank: FreelancerProfile = { headline: "", bio: "", skills: [], experienceYears: 0, availability: "available", portfolioUrl: "", completedProjects: 0, portfolioProjects: [], published: false };
const availability = { available: "Available", limited: "Limited availability", unavailable: "Unavailable" };
export type ProfileSavePatch = { name: string; freelancerProfile: FreelancerProfile; hourlyRate: AuthUser["hourlyRate"] | null };

async function resizeAvatar(file: File): Promise<string> {
  if (!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size > 5_000_000) throw new Error("Choose a JPG, PNG or WebP image under 5 MB.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 192;
    const ctx = canvas.getContext("2d");
    if (!ctx || !image.naturalWidth || !image.naturalHeight) throw new Error("Could not read this image.");
    const crop = Math.min(image.naturalWidth, image.naturalHeight);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0,0,192,192);
    ctx.drawImage(image, (image.naturalWidth-crop)/2, (image.naturalHeight-crop)/2, crop,crop,0,0,192,192);
    for (const quality of [0.8, 0.65, 0.45, 0.25]) {
      const data = canvas.toDataURL("image/jpeg", quality);
      if (data.startsWith("data:image/jpeg;base64,") && data.length <= 16000) return data;
    }
    throw new Error("Could not resize this image. Try a smaller photo.");
  } finally { URL.revokeObjectURL(url); }
}

export function FreelancerProfileCard({ user, onSave, completed = 0 }: { user: AuthUser; onSave: (patch: ProfileSavePatch) => Promise<void>; completed?: number }) {
  const profile = { ...blank, ...user.freelancerProfile };
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<FreelancerProfile>(profile);
  const [name, setName] = useState(user.name);
  const [skills, setSkills] = useState(profile.skills.join(", "));
  const [rate, setRate] = useState(String(user.hourlyRate?.amount ?? ""));
  const [currency, setCurrency] = useState<Currency>(user.hourlyRate?.currency ?? "INR");
  const [busy, setBusy] = useState(false);
  const [photoBusy,setPhotoBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error,setError] = useState(false);
  function open() {
    setDraft(profile); setName(user.name); setSkills(profile.skills.join(", ")); setRate(String(user.hourlyRate?.amount ?? "")); setCurrency(user.hourlyRate?.currency ?? "INR"); setMessage(""); setError(false); setEditing(true);
  }
  function changeProject(index:number, patch:Partial<PortfolioProject>) {
    setDraft(d => ({ ...d, portfolioProjects: (d.portfolioProjects ?? []).map((project,i)=>i===index?{...project,...patch}:project) }));
  }
  async function selectAvatar(file:File) {
    setPhotoBusy(true); setMessage(""); setError(false);
    try { const avatar=await resizeAvatar(file); setDraft(d=>({...d,avatar})); }
    catch (cause) {setError(true);setMessage(cause instanceof Error?cause.message:"Could not read image.");}
    finally{setPhotoBusy(false);}
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || photoBusy) return;
    setBusy(true); setMessage(""); setError(false);
    try {
      const list = skills.split(",").map(s => s.trim()).filter(Boolean);
      const amount = Number(rate);
      if (name.trim().length < 2) throw new Error("Enter your display name.");
      if (rate.trim() && (!Number.isFinite(amount) || amount < 1 || amount > 100000)) throw new Error("Enter a valid hourly rate.");
      const parsed=FreelancerProfileSchema.safeParse({...draft,skills:list});
      if(!parsed.success) throw new Error(parsed.error.issues[0]?.message || "Check your profile fields.");
      await onSave({ name:name.trim(), freelancerProfile: parsed.data, hourlyRate: rate.trim() ? { amount, currency } : null });
      setEditing(false); setMessage("Professional profile saved.");
    } catch (cause) { setError(true); setMessage(cause instanceof Error ? cause.message : "Could not save your profile."); }
    finally { setBusy(false); }
  }
  if (user.guest) return <section className="rounded-2xl border border-forest/20 bg-cream p-7 text-center">
    <UserRound size={42} className="mx-auto text-forest/70"/>
    <h2 className="mt-4 font-display text-2xl font-semibold">Create your professional profile</h2>
    <p className="mx-auto mt-2 max-w-md text-sm text-forestDeep/75">Sign in with a freelancer account to save your profile, showcase your work and make it visible to clients.</p>
    <div className="mt-5 flex flex-wrap justify-center gap-3"><Link className={primary} href="/login?next=/workspace">Sign in</Link><Link className={button} href="/register?role=freelancer&next=/workspace">Create account</Link></div>
  </section>;

  return <section aria-label="Professional profile" className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest/15 bg-cream p-4">
      <div><p className="font-semibold">{profile.published ? "Published profile" : "Private draft"}</p><p className="mt-1 text-sm text-forestDeep/70">{profile.published ? "Signed-in Rhea users can open your profile." : "Preview your profile before making it visible to clients."}</p></div>
      <div className="flex flex-wrap gap-2">
      {profile.published && !editing && <Link href={"/freelancer/profile/" + encodeURIComponent(user.id)} className={button + " inline-flex items-center gap-2"}><Eye size={16}/> View client profile</Link>}
      <button type="button" className={primary + " inline-flex items-center gap-2"} onClick={editing ? () => {setEditing(false); setMessage("");} : open} disabled={busy || photoBusy}>{editing ? "Cancel editing" : <><Pencil size={15}/> Edit professional profile</>}</button>
      </div>
    </div>
    {editing ? <form onSubmit={submit} className="rounded-2xl border border-forest/15 bg-cream p-5 sm:p-7">
      <fieldset disabled={busy || photoBusy} className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2 flex flex-wrap items-center gap-4">
          <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border border-forest/20 bg-forest/10 text-forest">{draft.avatar ? <img src={draft.avatar} alt="Profile photo preview" className="size-full object-cover"/>:<UserRound size={33}/>}</div>
          <div><label className={button + " inline-flex cursor-pointer items-center gap-2"}><Camera size={16}/> {photoBusy?"Processing…":"Upload profile photo"}<input type="file" aria-label="Upload profile photo" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void selectAvatar(file);}}/></label>{draft.avatar && <button type="button" className="ml-3 text-sm underline" onClick={()=>setDraft(d=>({...d,avatar:undefined}))}>Remove photo</button>}<p className="mt-2 text-xs text-forestDeep/70">JPG, PNG or WebP · maximum 5 MB</p></div>
        </div>
        <label className="text-sm font-medium">Display name<input className={field} required minLength={2} maxLength={60} value={name} onChange={e=>setName(e.target.value)}/></label>
        <label className="text-sm font-medium">Professional headline<input className={field} maxLength={100} value={draft.headline} onChange={e => setDraft({...draft, headline:e.target.value})} placeholder="Frontend developer & UI designer"/></label>
        <label className="text-sm font-medium sm:col-span-2">About you<textarea className={field} rows={4} maxLength={1200} value={draft.bio} onChange={e => setDraft({...draft,bio:e.target.value})} placeholder="Describe your expertise and the clients you help."/></label>
        <label className="text-sm font-medium sm:col-span-2">Skills (comma separated)<input className={field} maxLength={630} value={skills} onChange={e => setSkills(e.target.value)} placeholder="React, Next.js, UI/UX"/></label>
        <label className="text-sm font-medium">Years of experience<input className={field} type="number" required min={0} max={70} step={1} value={Number.isNaN(draft.experienceYears)?"":draft.experienceYears} onChange={e => setDraft({...draft,experienceYears:e.target.valueAsNumber})}/></label>
        <label className="text-sm font-medium">Completed career projects (self-reported)<input className={field} type="number" required min={0} max={100000} step={1} value={Number.isNaN(draft.completedProjects)?"":draft.completedProjects ?? 0} onChange={e=>setDraft({...draft,completedProjects:e.target.valueAsNumber})}/></label>
        <label className="text-sm font-medium">Standard hourly rate<input className={field} type="number" min={1} max={100000} step="0.01" value={rate} onChange={e=>setRate(e.target.value)}/></label>
        <label className="text-sm font-medium">Currency<select className={field} value={currency} onChange={e=>setCurrency(e.target.value as Currency)}>{ALLOWED_CURRENCIES.map(c=><option key={c}>{c}</option>)}</select></label>
        <label className="text-sm font-medium">Availability<select className={field} value={draft.availability} onChange={e=>setDraft({...draft,availability:e.target.value as FreelancerProfile["availability"]})}>{Object.entries(availability).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
        <label className="text-sm font-medium">Portfolio URL<input className={field} type="url" maxLength={500} value={draft.portfolioUrl} onChange={e=>setDraft({...draft,portfolioUrl:e.target.value})} placeholder="https://..."/></label>
        <div className="space-y-3 sm:col-span-2">
          <div className="flex items-center justify-between gap-3"><h3 className="font-display text-xl font-semibold">Selected projects</h3><button className={button+" inline-flex items-center gap-2"} type="button" disabled={(draft.portfolioProjects?.length??0)>=5} onClick={()=>setDraft(d=>({...d,portfolioProjects:[...(d.portfolioProjects??[]),{title:"",description:"",url:""}]}))}><Plus size={16}/> Add project</button></div>
          {(draft.portfolioProjects??[]).map((project,index)=><div key={index} className="grid gap-3 rounded-xl border border-forest/15 p-4">
            <div className="flex justify-end"><button type="button" className="inline-flex items-center gap-1 text-sm text-coralInk" onClick={()=>setDraft(d=>({...d,portfolioProjects:d.portfolioProjects?.filter((_,i)=>i!==index)}))}><Trash2 size={15}/> Remove project {index+1}</button></div>
            <label className="text-sm font-medium">Project {index+1} title<input className={field} required maxLength={80} value={project.title} onChange={e=>changeProject(index,{title:e.target.value})}/></label>
            <label className="text-sm font-medium">Description<textarea className={field} rows={2} maxLength={300} value={project.description} onChange={e=>changeProject(index,{description:e.target.value})}/></label>
            <label className="text-sm font-medium">Project URL<input className={field} type="url" maxLength={500} value={project.url} onChange={e=>changeProject(index,{url:e.target.value})}/></label>
          </div>)}
        </div>
        <label className="sm:col-span-2 flex items-start gap-3 rounded-xl border border-forest/20 p-4 text-sm"><input className="mt-1 accent-forest" type="checkbox" checked={!!draft.published} onChange={e=>setDraft({...draft,published:e.target.checked})}/><span><strong>Publish profile for clients</strong><span className="mt-1 block text-forestDeep/70">Your professional details and portfolio will be visible to signed-in Rhea users. Your email and private briefs remain private.</span></span></label>
      </fieldset>
      <button type="submit" disabled={busy||photoBusy} className={primary+" mt-5"}>{busy?"Saving…":"Save professional profile"}</button>
    </form> : <ClientProfileView profile={freelancerProfilePreview(user, completed)}/>}
    {message && <p role={error?"alert":"status"} className={"rounded-xl border border-forest/15 p-3 text-sm "+(error?"text-coralInk":"text-forest")}>{message}</p>}
  </section>;
}
