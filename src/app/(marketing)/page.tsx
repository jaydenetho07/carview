import Link from "next/link";
import { AI_DISCLOSURE, BRAND_NAME, BRAND_TAGLINE } from "@config/brand";
import { PricingTable } from "@/components/marketing/pricing-table";
import { Reveal } from "@/components/marketing/reveal";
import { RoiCalculator } from "@/components/marketing/roi-calculator";

const AUDIENCES = [
  "Independent dealers",
  "Used car yards",
  "Wholesalers",
  "Marketplace sellers",
  "Dealer groups",
  "Detailers and resellers",
];

const STATS = [
  { value: "6-12", label: "photos in, one video out", accent: true },
  { value: "3", label: "signature camera moves", accent: false },
  { value: "15/30s", label: "listing and social lengths", accent: true },
  { value: "Minutes", label: "from upload to download", accent: false },
];

const STEPS = [
  {
    title: "Upload",
    body: "Shoot 6 to 12 photos on your phone. The checklist shows you exactly which angles to take.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
        <path
          d="M4 16.5V7a2 2 0 0 1 2-2h2l1.2-1.6A1 1 0 0 1 10 3h4a1 1 0 0 1 .8.4L16 5h2a2 2 0 0 1 2 2v9.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <circle cx="12" cy="11.5" r="3.2" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    title: "Blur",
    body: "Plates are found and boxed for you. You check every photo, adjust the boxes, and the blur is burned in.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
        <path
          d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M9 12h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "Render",
    body: "Pick one of three camera moves and a length. The orbit is locked, level and steady, like a drone on rails.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" strokeDasharray="34 12" />
        <circle cx="12" cy="12" r="2.6" fill="currentColor" />
        <circle cx="18.5" cy="5.5" r="2" fill="currentColor" />
      </svg>
    ),
  },
  {
    title: "Download",
    body: "Grab the finished MP4 from your dashboard and drop it straight into your listing and socials.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
        <path
          d="M12 4v10m0 0 4-4m-4 4-4-4"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M5 17v1a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-1"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
];

const PRIVACY_POINTS = [
  "Plates found and boxed automatically",
  "You review every photo before anything renders",
  "Blur is burned into the photos, not overlaid",
  "Originals stay in private storage, always",
];

const PRESETS = [
  {
    name: "Full orbit",
    body: "One complete lap of the car at a locked height and steady speed. The classic walkaround, without the walk.",
  },
  {
    name: "Front 180 sweep",
    body: "A smooth arc across the nose, three quarter to three quarter. Made for the hero shot at the top of a listing.",
  },
  {
    name: "Rear to front reveal",
    body: "Trails down the side of the car and lands on the front three quarter. The slow reveal that stops the scroll.",
  },
];

const FAQS = [
  {
    q: "What photos should I take?",
    a: "Front three quarter, side profile, rear three quarter, front, rear and a wheel close-up. Add interior or detail shots if you like. Shoot in good light with the whole car in frame. The upload screen walks you through it.",
  },
  {
    q: "How long does a video take?",
    a: "Most videos are ready within minutes of submitting. You get an email the moment your video is done, and you can watch progress on your dashboard.",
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
    a: `${AI_DISCLOSURE} We recommend disclosing this in your listings. The car in the video is always built from the photos of the actual car you upload.`,
  },
];

function Check() {
  return (
    <svg viewBox="0 0 16 16" className="mt-1 h-4 w-4 shrink-0 text-accent" fill="none" aria-hidden="true">
      <path
        d="M3 8.5 6.5 12 13 4.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-accent">
      <span className="h-px w-6 bg-accent/60" />
      {children}
    </p>
  );
}

function EyebrowLeft({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-accent">
      <span className="h-px w-6 bg-accent/60" />
      {children}
    </p>
  );
}

export default function LandingPage() {
  return (
    <div className="overflow-x-clip">
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden">
        {/* Full-bleed background footage, heavily darkened */}
        <video
          src="/sample/hero-bg.mp4"
          poster="/sample/hero-bg-poster.jpg"
          autoPlay
          loop
          muted
          playsInline
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-carbon/75 via-carbon/40 to-carbon" />
        <div className="hero-grid pointer-events-none absolute inset-0" />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 55% 45% at 50% -5%, rgba(255,92,26,0.16), transparent)",
          }}
        />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 px-4 pb-24 pt-20 lg:grid-cols-[1.05fr_1fr] lg:pb-32 lg:pt-28">
          <div>
            <p className="w-fit rounded-full border border-accent/40 bg-accent/10 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-accent">
              For car dealers and resellers
            </p>
            <h1 className="mt-6 text-4xl leading-[1.08] text-primary sm:text-5xl lg:text-[3.5rem] xl:text-[4rem]">
              Upload photos of the car. Get a{" "}
              <span className="accent-serif">cinematic</span> walkaround video.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-secondary">
              {BRAND_TAGLINE}
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/signup"
                className="btn-glow rounded-full bg-accent px-8 py-4 text-lg font-bold text-white"
              >
                Get started
              </Link>
              <Link
                href="/#example"
                className="rounded-full border border-white/20 px-8 py-4 text-lg font-semibold text-primary transition hover:border-accent"
              >
                See an example
              </Link>
            </div>
            <p className="mt-7 text-sm text-secondary/70">
              No lighting rig. No videographer. No editing.
            </p>
          </div>

          <div className="relative">
            <div className="panel overflow-hidden rounded-2xl shadow-2xl">
              <video
                src="/sample/hero-loop.mp4"
                poster="/sample/hero-poster.jpg"
                autoPlay
                loop
                muted
                playsInline
                className="aspect-video w-full bg-surface"
              />
            </div>
            <div className="chip-float absolute -left-4 -top-5 flex items-center gap-2.5 rounded-xl border border-line bg-carbon/90 px-4 py-2.5 shadow-xl backdrop-blur">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent/15 text-accent">
                <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
                  <path
                    d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span>
                <span className="block text-sm font-bold text-primary">
                  Plates blurred
                </span>
                <span className="block text-xs text-secondary">
                  before every render
                </span>
              </span>
            </div>
            <div className="chip-float-delayed absolute -bottom-5 -right-3 flex items-center gap-2.5 rounded-xl border border-line bg-carbon/90 px-4 py-2.5 shadow-xl backdrop-blur">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
                  <path
                    d="M3 8.5 6.5 12 13 4.5"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span>
                <span className="block text-sm font-bold text-primary">
                  Render complete
                </span>
                <span className="block text-xs text-secondary">
                  full orbit · 15 seconds
                </span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Audience marquee ---------- */}
      <section className="border-y border-line bg-carbon-deep py-8">
        <p className="text-center text-xs font-bold uppercase tracking-[0.3em] text-secondary/50">
          Built for
        </p>
        <div className="relative mt-5 overflow-hidden">
          <div className="marquee-track flex w-max items-center gap-14 pr-14">
            {[...AUDIENCES, ...AUDIENCES].map((audience, i) => (
              <span
                key={i}
                className="whitespace-nowrap text-lg font-bold uppercase tracking-[0.15em] text-secondary/40"
              >
                {audience}
              </span>
            ))}
          </div>
          <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-carbon-deep to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-carbon-deep to-transparent" />
        </div>
      </section>

      {/* ---------- Stats strip ---------- */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16">
        <Reveal>
          <div className="panel grid grid-cols-2 gap-y-10 rounded-2xl px-6 py-10 md:grid-cols-4">
            {STATS.map((stat) => (
              <div key={stat.label} className="text-center">
                <p
                  className={`font-display text-4xl sm:text-5xl ${stat.accent ? "text-accent" : "text-primary"}`}
                >
                  {stat.value}
                </p>
                <p className="mt-2 text-xs text-secondary/70">{stat.label}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ---------- How it works ---------- */}
      <section id="how-it-works" className="scroll-mt-20 border-t border-line">
        <div className="mx-auto w-full max-w-6xl px-4 py-24">
          <Reveal>
            <Eyebrow>The flow</Eyebrow>
            <h2 className="mt-4 text-center text-4xl text-primary sm:text-5xl">
              Upload → Blur → Render → Download
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-center text-secondary">
              The whole job, from the photos on your phone to the video on your
              listing, in one sitting.
            </p>
          </Reveal>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <Reveal key={step.title} delay={i * 90}>
                <div className="panel h-full rounded-2xl p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-accent/30 bg-accent/10 text-accent">
                      {step.icon}
                    </span>
                    <span className="rounded-full border border-line bg-white/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-secondary">
                      Step {i + 1}
                    </span>
                  </div>
                  <h3 className="mt-5 text-xl text-primary">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-secondary">
                    {step.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Plate privacy ---------- */}
      <section className="border-t border-line bg-carbon-deep">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-4 py-24 lg:grid-cols-2">
          <Reveal>
            <EyebrowLeft>Plate privacy</EyebrowLeft>
            <h2 className="mt-4 max-w-md text-4xl leading-tight text-primary sm:text-5xl">
              Plates blurred before anything renders
            </h2>
            <p className="mt-5 max-w-md leading-relaxed text-secondary">
              A rego on the internet is a problem you do not need. {BRAND_NAME}{" "}
              treats plate privacy as a hard gate, not an afterthought.
            </p>
            <ul className="mt-7 space-y-3.5 text-sm text-secondary">
              {PRIVACY_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-3">
                  <Check />
                  {point}
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={120}>
            {/* Browser-chrome mockup of the blur review step */}
            <div className="panel overflow-hidden rounded-2xl shadow-2xl">
              <div className="flex items-center gap-2 border-b border-line bg-white/[0.03] px-4 py-3">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
                <span className="ml-3 rounded-md bg-white/5 px-3 py-1 text-xs text-secondary/70">
                  app · new video · plate check
                </span>
              </div>
              <div className="p-4">
                <div className="relative overflow-hidden rounded-lg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/marketing/demo-car.jpg"
                    alt="Blur review step with a blur box over the number plate"
                    className="w-full"
                  />
                  <div
                    className="absolute border-2 border-accent bg-white/20 backdrop-blur-md"
                    style={{ left: "41%", top: "70.5%", width: "18%", height: "7%" }}
                  >
                    <span className="absolute -right-2 -top-2 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[9px] font-bold text-white">
                      x
                    </span>
                  </div>
                  <span className="absolute left-3 top-3 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white">
                    1 plate found
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-secondary">
                  <span>Photo 4 of 8 · 1 blur box</span>
                  <span className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1 font-bold text-accent">
                    Blur locked in
                  </span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------- Camera moves / example ---------- */}
      <section id="example" className="scroll-mt-20 border-t border-line">
        <div className="mx-auto w-full max-w-6xl px-4 py-24">
          <Reveal>
            <Eyebrow>The output</Eyebrow>
            <h2 className="mt-4 text-center text-4xl text-primary sm:text-5xl">
              One car. Three signature laps.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-center text-secondary">
              Locked height, constant radius, steady speed. Every render moves
              like a drone on rails, never like a phone on legs.
            </p>
          </Reveal>

          {/* One example slot per camera move. All three show the same
              sample render for now, until move-specific examples land. */}
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {PRESETS.map((preset, i) => (
              <Reveal key={preset.name} delay={i * 90}>
                <div className="panel h-full overflow-hidden rounded-2xl shadow-xl">
                  <div className="relative">
                    <video
                      src="/sample/example-render.mp4"
                      poster="/sample/example-poster.jpg"
                      controls
                      playsInline
                      preload="none"
                      className="aspect-video w-full bg-surface"
                    />
                    <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-secondary">
                      Sample render
                    </span>
                  </div>
                  <div className="p-5">
                    <h3 className="text-lg text-primary">{preset.name}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-secondary">
                      {preset.body}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal delay={200}>
            <p className="mt-8 text-center text-xs text-secondary/70">
              {AI_DISCLOSURE}
            </p>
          </Reveal>
        </div>
      </section>

      {/* ---------- Do the maths ---------- */}
      <section className="border-t border-line bg-carbon-deep">
        <div className="mx-auto w-full max-w-4xl px-4 py-24">
          <Reveal>
            <Eyebrow>The economics</Eyebrow>
            <h2 className="mt-4 text-center text-4xl text-primary sm:text-5xl">
              Do the maths
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-center text-secondary">
              Drag the sliders. Compare what you pay a videographer with a flat
              monthly plan.
            </p>
          </Reveal>
          <Reveal delay={120} className="mt-12">
            <RoiCalculator />
          </Reveal>
        </div>
      </section>

      {/* ---------- Pricing ---------- */}
      <section id="pricing" className="scroll-mt-20 border-t border-line">
        <div className="mx-auto w-full max-w-6xl px-4 py-24">
          <Reveal>
            <Eyebrow>Pricing</Eyebrow>
            <h2 className="mt-4 text-center text-4xl text-primary sm:text-5xl">
              Priced for the lot, not the film studio
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-center text-secondary">
              Every plan is a set number of videos per month. AUD pricing,
              cancel any time.
            </p>
          </Reveal>
          <Reveal delay={120} className="mt-14">
            <PricingTable />
          </Reveal>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section id="faq" className="scroll-mt-20 border-t border-line bg-carbon-deep">
        <div className="mx-auto w-full max-w-3xl px-4 py-24">
          <Reveal>
            <Eyebrow>FAQ</Eyebrow>
            <h2 className="mt-4 text-center text-4xl text-primary sm:text-5xl">
              Questions dealers ask
            </h2>
          </Reveal>
          <div className="mt-12 space-y-3">
            {FAQS.map((faq, i) => (
              <Reveal key={faq.q} delay={i * 60}>
                <details className="group panel rounded-xl px-5 py-4 open:border-accent/40">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-primary [&::-webkit-details-marker]:hidden">
                    {faq.q}
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      className="h-4 w-4 shrink-0 text-secondary transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    >
                      <path
                        d="m4 6 4 4 4-4"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-secondary">
                    {faq.a}
                  </p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Final CTA ---------- */}
      <section className="relative border-t border-line">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 50% 60% at 50% 100%, rgba(255,92,26,0.14), transparent)",
          }}
        />
        <div className="relative mx-auto w-full max-w-4xl px-4 py-28 text-center">
          <Reveal>
            <h2 className="text-5xl leading-tight text-primary sm:text-6xl">
              Every car on your lot deserves its{" "}
              <span className="accent-serif">lap</span>.
            </h2>
            <p className="mx-auto mt-6 max-w-xl text-lg text-secondary">
              Sign up now, upload the photos of your next listing, and its video
              can be live today.
            </p>
            <Link
              href="/signup"
              className="btn-glow mt-10 inline-block rounded-full bg-accent px-10 py-4 text-lg font-bold text-white"
            >
              Get started
            </Link>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
