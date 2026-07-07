import Link from "next/link";
import { AI_DISCLOSURE, BRAND_NAME, BRAND_TAGLINE } from "@config/brand";
import { PricingTable } from "@/components/marketing/pricing-table";

const STEPS = [
  {
    title: "Upload your photos",
    body: "Take 6 to 12 photos of the car with your phone. Our checklist shows you exactly which angles to shoot.",
  },
  {
    title: "Check the plates",
    body: "We find the number plates and blur them before anything is rendered. You review every photo, so nothing slips through.",
  },
  {
    title: "Download your video",
    body: "Pick a camera move and length, and minutes later a cinematic walkaround video is ready for your listing and socials.",
  },
];

const FAQS = [
  {
    q: "What photos should I take?",
    a: "Front three quarter, side profile, rear three quarter, front, rear and a wheel close-up. Add interior or detail shots if you like. Shoot in good light with the whole car in frame. The upload screen walks you through it.",
  },
  {
    q: "How long does a video take?",
    a: "Most videos are ready within minutes of submitting. You will get an email the moment your video is done, and you can watch progress on your dashboard.",
  },
  {
    q: "What happens to the number plates?",
    a: "Plate privacy is built in and mandatory. Plates are detected automatically, you confirm the blur on every photo, and the blur is burned into the images before any rendering happens.",
  },
  {
    q: "Can I cancel?",
    a: "Yes, any time from the billing page. You keep your remaining videos until the end of the period you have paid for.",
  },
  {
    q: "Are the videos real footage?",
    a: AI_DISCLOSURE +
      " We recommend disclosing this in your listings. The car in the video is always built from the photos of the actual car you upload.",
  },
];

export default function LandingPage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 60% 50% at 50% -10%, rgba(255,92,26,0.18), transparent)",
          }}
        />
        <div className="mx-auto w-full max-w-6xl px-4 pb-20 pt-24 text-center">
          <p className="mx-auto w-fit rounded-full border border-accent/40 bg-accent/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-accent">
            For car dealers and resellers
          </p>
          <h1 className="mx-auto mt-6 max-w-4xl text-5xl leading-tight text-primary sm:text-6xl">
            Upload photos of the car. Get a cinematic walkaround video.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-secondary">
            {BRAND_TAGLINE}
          </p>
          <div className="mt-8 flex items-center justify-center gap-4">
            <Link
              href="/signup"
              className="rounded-lg bg-accent px-7 py-3.5 text-lg font-bold text-white transition hover:brightness-110"
            >
              Get started
            </Link>
            <Link
              href="/#example"
              className="rounded-lg border border-white/20 px-7 py-3.5 text-lg font-semibold text-primary transition hover:border-accent"
            >
              See an example
            </Link>
          </div>
          <p className="mt-6 text-xs text-secondary">
            No lighting rig. No videographer. No editing.
          </p>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-t border-white/10">
        <div className="mx-auto w-full max-w-6xl px-4 py-20">
          <h2 className="text-center text-4xl text-primary">How it works</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <div key={step.title} className="rounded-2xl bg-surface p-7">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent font-display text-lg text-white">
                  {i + 1}
                </span>
                <h3 className="mt-4 text-xl text-primary">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-secondary">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Example video */}
      <section id="example" className="border-t border-white/10">
        <div className="mx-auto w-full max-w-4xl px-4 py-20 text-center">
          <h2 className="text-4xl text-primary">See it in motion</h2>
          <p className="mx-auto mt-3 max-w-xl text-secondary">
            One lap around the car, locked height, steady speed. This is the
            kind of shot buyers stop scrolling for.
          </p>
          <div className="relative mt-8 overflow-hidden rounded-2xl border border-white/10">
            <video
              src="/sample/lapshot-sample.mp4"
              controls
              muted
              playsInline
              className="aspect-video w-full bg-surface"
            />
            <span className="absolute left-3 top-3 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-secondary">
              Placeholder sample. Real renders are built from your photos.
            </span>
          </div>
          <p className="mt-4 text-xs text-secondary">{AI_DISCLOSURE}</p>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="border-t border-white/10">
        <div className="mx-auto w-full max-w-6xl px-4 py-20">
          <h2 className="text-center text-4xl text-primary">
            Simple plans, priced for the lot
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-secondary">
            Every plan is a set number of videos per month. AUD pricing, cancel
            any time.
          </p>
          <div className="mt-12">
            <PricingTable />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-white/10">
        <div className="mx-auto w-full max-w-3xl px-4 py-20">
          <h2 className="text-center text-4xl text-primary">
            Questions dealers ask
          </h2>
          <div className="mt-10 space-y-4">
            {FAQS.map((faq) => (
              <details
                key={faq.q}
                className="group rounded-xl bg-surface p-5 open:ring-1 open:ring-accent/40"
              >
                <summary className="cursor-pointer list-none font-semibold text-primary">
                  {faq.q}
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-secondary">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="border-t border-white/10">
        <div className="mx-auto w-full max-w-6xl px-4 py-20 text-center">
          <h2 className="text-4xl text-primary">
            Your next listing deserves better than 12 static photos
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-secondary">
            Join {BRAND_NAME} and turn the photos you already take into videos
            that sell cars.
          </p>
          <Link
            href="/signup"
            className="mt-8 inline-block rounded-lg bg-accent px-8 py-4 text-lg font-bold text-white transition hover:brightness-110"
          >
            Get started
          </Link>
        </div>
      </section>
    </div>
  );
}
