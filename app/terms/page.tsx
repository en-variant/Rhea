import Link from 'next/link';

export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12 text-forestDeep">
      <Link
        href="/"
        className="inline-flex items-center text-sm font-medium underline underline-offset-4 hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
      >
        Back to Rhea
      </Link>
      <h1 className="mt-6 font-display text-4xl font-semibold tracking-tight">
        Terms of use
      </h1>
      <p className="mt-3 text-base text-forestDeep/80">
        Clear rules for using Rhea Notebook.
      </p>

      <div className="mt-8 space-y-6 text-sm leading-7">
        <section className="rounded-2xl border border-forest/15 bg-creamSoft/60 p-6">
          <h2 className="font-display text-xl font-semibold">Planning tool, not a contract</h2>
          <p className="mt-2">
            Rhea helps clients and freelancers turn project requests into structured briefs with explicit quotes and estimates. Effort and cost estimates are planning aids only—not binding quotes or legal contracts.
          </p>
        </section>

        <section className="rounded-2xl border border-forest/15 bg-creamSoft/60 p-6">
          <h2 className="font-display text-xl font-semibold">Your account and content</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>You are responsible for keeping your password private and for the project text you enter.</li>
            <li>Accounts store your name, email, hashed password, role, optional profile details, and briefs you explicitly click <strong>Save to my account</strong> to store.</li>
            <li>Guest sessions are temporary and are not saved to the database.</li>
            <li>Optional AI question generation sends redacted text (emails and phone numbers hidden; names and addresses not hidden) to the configured AI provider only when you opt in.</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-forest/15 bg-creamSoft/60 p-6">
          <h2 className="font-display text-xl font-semibold">Privacy</h2>
          <p className="mt-2">
            Read the{' '}
            <Link href="/privacy" className="underline underline-offset-2">
              Privacy notice
            </Link>{' '}
            for full details on stored data and how to delete your account at any time.
          </p>
        </section>
      </div>
    </main>
  );
}
