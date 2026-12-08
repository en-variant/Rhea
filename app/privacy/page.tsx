import Link from 'next/link';

export default function PrivacyNoticePage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 text-forestDeep">
      <Link href="/" className="text-sm underline underline-offset-4">Back to Rhea</Link>
      <h1 className="mt-5 font-display text-3xl font-semibold">Privacy notice for AI questions</h1>
      <div className="mt-5 space-y-4 text-sm leading-7">
        <p>AI questions are optional. Rhea asks for consent on Review before sending your project request to the configured OpenAI-compatible service using the OpenAI Luna 6 deployment. You can turn AI questions off in the Options menu.</p>
        <p>Rhea hides email addresses and phone numbers before sending the request. This is a simple pattern-based redaction; names and street addresses are not redacted. Please remove personal details you do not want to share before accepting.</p>
        <p>The service generates suggested questions and general option effects from your request. AI suggestions can be wrong. Your freelancer confirms the effects, and only an explicit choice you make is treated as confirmed in the brief.</p>
        <p>Answered AI questions are stored as snapshots in your browser and may be included in a share link or downloaded brief. Share links contain the original request text and answered AI snapshots. Anyone with a share link can read that content.</p>
      </div>
    </main>
  );
}
