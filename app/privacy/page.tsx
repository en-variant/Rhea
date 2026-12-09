import Link from 'next/link';

export default function PrivacyNoticePage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12 text-forestDeep">
      <Link
        href="/"
        className="inline-flex items-center text-sm font-medium underline underline-offset-4 hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
      >
        Back to Rhea
      </Link>
      <h1 className="mt-6 font-display text-4xl font-semibold tracking-tight">
        Privacy notice
      </h1>
      <p className="mt-3 text-base text-forestDeep/80">
        Plain-language summary of what Rhea stores and sends.
      </p>

      <div className="mt-8 space-y-6 text-base leading-7">
        <section className="rounded-2xl border border-forest/15 bg-creamSoft/60 p-6">
          <h2 className="font-display text-xl font-semibold">What your account stores</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6">
            <li>
              <strong>Account details:</strong> your name, email address, hashed password (never stored in plain text), role (client or freelancer), and optional profile fields (business or studio name, focus area, and freelancer hourly rate).
            </li>
            <li>
              <strong>Saved briefs:</strong> project briefs are stored in your account only when you click <strong>Save to my account</strong>. Otherwise, work stays in your browser.
            </li>
            <li>
              <strong>Guest sessions:</strong> guests are not stored in the database. Your temporary guest session expires automatically after two hours.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-forest/15 bg-creamSoft/60 p-6">
          <h2 className="font-display text-xl font-semibold">AI questions (opt-in)</h2>
          <p className="mt-3 text-sm leading-6">
            AI questions are optional and turned on only when you choose to use them. Before sending your project request to the configured AI provider, Rhea hides email addresses and phone numbers with pattern matching. <strong>Names and street addresses are not hidden</strong>, so please remove personal details you do not want to share before enabling AI questions.
          </p>
        </section>

        <section className="rounded-2xl border border-forest/15 bg-creamSoft/60 p-6">
          <h2 className="font-display text-xl font-semibold">Cookies &amp; deleting your data</h2>
          <p className="mt-3 text-sm leading-6">
            Rhea uses strictly necessary <code>httpOnly</code> cookies to keep you signed in. You can update your profile or permanently delete your account, active sessions, and saved briefs at any time from{' '}
            <Link href="/account" className="underline underline-offset-2">
              your account settings
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
