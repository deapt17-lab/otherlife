export const metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <article className="mx-auto max-w-2xl px-5 py-14 space-y-5 text-offwhite/80 leading-relaxed">
      <h1 className="font-display text-5xl text-offwhite">Privacy</h1>
      <h2 className="font-display text-2xl text-offwhite">What we collect</h2>
      <p>Only what you choose to share: your first name, age range, interests and personality words, and optionally your occupation, your greatest ambition, what matters most to you, whether you would choose power, freedom, knowledge or love, and a path in life you never pursued. Optionally an email address (to save and recover your lives, and to send you the dossiers and stories you buy or finish; if you pay without adding one, we send your dossier to the email you gave at checkout) and a photo (to create a portrait).</p>
      <h2 className="font-display text-2xl text-offwhite">How it is used</h2>
      <p>Your answers are sent to our AI providers solely to write your fictional story. We do not use them to infer sensitive characteristics, and we never present results as predictions or assessments.</p>
      <h2 className="font-display text-2xl text-offwhite">Photos</h2>
      <p>Photos are uploaded only with your explicit consent, stored privately, used only as a visual reference for your portrait, and deleted as soon as the portrait is created — or automatically after 7 days if it never is. To create the portrait, the photo is sent through a short-lived private link to our image-generation provider, fal.ai, which processes it only to produce your portrait.</p>
      <h2 className="font-display text-2xl text-offwhite">Payments</h2>
      <p>Payments are processed by Stripe. We never see or store your card details. Stories are written by Anthropic&apos;s Claude AI and portraits are drawn by fal.ai; these providers receive only what is needed to create your content.</p>
      <h2 className="font-display text-2xl text-offwhite">Your choices</h2>
      <p>You can delete all your lives, answers and photos at any time from My lives. Purchase records are retained without personal details where required for tax and accounting.</p>
      <h2 className="font-display text-2xl text-offwhite">Analytics & cookies</h2>
      <p>We use one essential cookie to remember which lives belong to you.</p>
      <p>We also use PostHog product analytics to understand how people move through the site, such as which pages are visited, which universe is chosen and whether a purchase completes. This uses a cookie and your browser’s local storage. We do not record sessions, and the text you type into the questionnaire is never sent to our analytics. Analytics data is processed by PostHog in the United States.</p>
    </article>
  );
}
