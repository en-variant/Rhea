import { ArrowUpRight, BriefcaseBusiness, CalendarDays, Globe, MapPin, UserRound, Wallet } from 'lucide-react';
import type { ClientFreelancerProfile } from '@/lib/freelancer-profile';
import { formatMoney } from '@/lib/freelancer-estimate';

const availability = { available: 'Available for work', limited: 'Limited availability', unavailable: 'Not available' };
const safeAvatar = (value?: string) => value && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value) && value.length <= 16000;
const safeImageSrc = (value?: string) =>
  Boolean(value && (/^https?:\/\//i.test(value) || /^data:image\/(png|jpeg|webp);base64,/i.test(value)));

export function ClientProfileView({ profile }: { profile: ClientFreelancerProfile }) {
  return (
    <article className="overflow-hidden rounded-3xl border border-forest/20 bg-cream shadow-sm" aria-label="Client-facing freelancer profile">
      <div className="h-24 bg-forest sm:h-32" style={{ backgroundImage: 'linear-gradient(125deg, #15382c, #427258)' }} />
      <div className="px-5 pb-6 sm:px-8">
        <div className="-mt-10 flex flex-wrap items-end gap-4">
          <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-cream bg-creamSoft text-forest shadow-sm">
            {safeAvatar(profile.avatar) ? <img src={profile.avatar} alt="" className="size-full object-cover" /> : <UserRound size={40} aria-hidden="true" />}
          </div>
          <div className="min-w-0 flex-1 pb-1">
            <h2 className="break-words font-display text-3xl font-semibold">{profile.name}</h2>
            <p className="mt-1 break-words text-sm text-forestDeep/80">{profile.headline || 'Freelancer'}</p>
            {(profile.location || (profile.languages && profile.languages.length > 0)) && (
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-forestDeep/75">
                {profile.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                    <span>{profile.location}</span>
                  </span>
                )}
                {profile.languages && profile.languages.length > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Globe className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                    <span>{profile.languages.join(', ')}</span>
                  </span>
                )}
              </div>
            )}
          </div>
          <span className={'rounded-full px-3 py-1.5 text-xs font-semibold ' + (profile.availability === 'available' ? 'bg-forest/10 text-forest' : 'bg-gold/20 text-forestDeep')}>
            {availability[profile.availability]}
          </span>
        </div>

        <div className="my-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-forest/15 p-3">
            <Wallet size={17} className="text-forest/75" aria-hidden="true" />
            <p className="mt-2 font-display text-xl font-semibold">
              {profile.hourlyRate ? formatMoney(profile.hourlyRate.amount, profile.hourlyRate.currency) + '/hr' : 'Rate on request'}
            </p>
            <p className="mt-1 text-xs text-forestDeep/70">Standard hourly rate</p>
          </div>
          <div className="rounded-xl border border-forest/15 p-3">
            <CalendarDays size={17} className="text-forest/75" aria-hidden="true" />
            <p className="mt-2 font-display text-xl font-semibold">{profile.experienceYears} years</p>
            <p className="mt-1 text-xs text-forestDeep/70">Experience · self-reported</p>
          </div>
          <div className="rounded-xl border border-forest/15 p-3">
            <BriefcaseBusiness size={17} className="text-forest/75" aria-hidden="true" />
            <p className="mt-2 font-display text-xl font-semibold">
              {profile.completedProjects > 0 ? profile.completedProjects : profile.portfolioProjects.length} projects
            </p>
            <p className="mt-1 text-xs text-forestDeep/70">
              {profile.completedProjects > 0 ? 'Career total · self-reported' : 'Showcased portfolio projects'}
            </p>
            <p className="mt-1 text-xs text-forestDeep/70">{profile.rheaCompleted} marked completed in Rhea</p>
          </div>
        </div>

        <div className="space-y-5 border-t border-forest/15 pt-5">
          <section>
            <h3 className="font-display text-xl font-semibold">About</h3>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">
              {profile.bio || 'No bio added yet.'}
            </p>
          </section>

          <section>
            <h3 className="font-display text-xl font-semibold">Skills &amp; services</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {profile.skills.length ? (
                profile.skills.map((skill) => (
                  <span key={skill} className="rounded-full bg-forest/10 px-3 py-1.5 text-xs font-medium">
                    {skill}
                  </span>
                ))
              ) : (
                <p className="text-sm text-forestDeep/70">No skills listed yet.</p>
              )}
            </div>
          </section>

          {profile.servicePrices && profile.servicePrices.length > 0 && (
            <section>
              <h3 className="font-display text-xl font-semibold">Starting prices per service</h3>
              <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {profile.servicePrices.map((sp) => (
                  <div key={sp.service} className="flex items-center justify-between rounded-xl border border-forest/15 bg-white/50 px-3 py-2 text-sm">
                    <span className="font-medium text-forestDeep">{sp.service}</span>
                    <span className="font-mono text-xs font-semibold text-forest">
                      From {formatMoney(sp.amount, (sp.currency ?? profile.hourlyRate?.currency ?? 'INR') as 'USD' | 'EUR' | 'GBP' | 'INR')}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xl font-semibold">Portfolio projects</h3>
              {profile.portfolioUrl && (
                <a href={profile.portfolioUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-medium underline">
                  View portfolio <ArrowUpRight size={14} />
                </a>
              )}
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {profile.portfolioProjects.map((project, i) => (
                <article key={i} className="rounded-xl border border-forest/15 bg-white/60 p-4 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h4 className="break-words font-semibold text-forestDeep">{project.title}</h4>
                    {project.role && (
                      <span className="rounded-full bg-creamSoft px-2.5 py-0.5 font-mono text-[11px] font-medium text-forestDeep">
                        {project.role}
                      </span>
                    )}
                  </div>
                  {project.images && project.images.filter((src) => safeImageSrc(src)).length > 0 && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      {project.images.filter((src) => safeImageSrc(src)).slice(0, 2).map((src, imgIdx) => (
                        <img
                          key={imgIdx}
                          src={src}
                          alt={`${project.title} preview ${imgIdx + 1}`}
                          className="h-24 w-full rounded-lg border border-forest/10 object-cover"
                        />
                      ))}
                    </div>
                  )}
                  <p className="whitespace-pre-wrap break-words text-sm text-forestDeep/80">{project.description}</p>
                  {project.url && (
                    <a href={project.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-forest underline">
                      View project <ArrowUpRight size={12} />
                    </a>
                  )}
                </article>
              ))}
            </div>
            {!profile.portfolioProjects.length && !profile.portfolioUrl && (
              <p className="mt-2 text-sm text-forestDeep/70">No portfolio projects listed yet.</p>
            )}
          </section>
        </div>
      </div>
    </article>
  );
}
