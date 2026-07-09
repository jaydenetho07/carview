"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { BlurEditor, type EditorBox } from "@/components/app/blur-editor";
import {
  DURATIONS,
  PRESETS,
  type DurationS,
  type PresetId,
} from "@/lib/prompts/prompt-blocks";
import { createClient } from "@/lib/supabase/client";

const MIN_PHOTOS = 6;
const MAX_PHOTOS = 12;
const MAX_FILE_MB = 15;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

const CHECKLIST = [
  { label: "Front three quarter", hint: "the hero shot, nose angled toward you" },
  { label: "Side profile", hint: "full length, straight on" },
  { label: "Rear three quarter", hint: "tail angled toward you" },
  { label: "Front", hint: "straight on, grille centred" },
  { label: "Rear", hint: "straight on, tailgate centred" },
  { label: "Wheels", hint: "one clean close-up" },
  { label: "Extras (optional)", hint: "interior, engine bay, badges" },
];

type Step = "upload" | "blur" | "settings";
type SourceMode = "upload" | "import";

interface PhotoState {
  path: string;
  previewUrl: string;
  boxes: EditorBox[];
}

export function NewVideoWizard() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("upload");
  const [mode, setMode] = useState<SourceMode>("upload");
  const [listingUrl, setListingUrl] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [photos, setPhotos] = useState<PhotoState[]>([]);
  const [preset, setPreset] = useState<PresetId>("full_orbit");
  const [durationS, setDurationS] = useState<DurationS>(15);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [detectionEnabled, setDetectionEnabled] = useState(false);
  const [platesConfirmed, setPlatesConfirmed] = useState(false);

  const previews = useMemo(
    () => files.map((f) => URL.createObjectURL(f)),
    [files]
  );

  function pickFiles(list: FileList | null) {
    if (!list) return;
    setError(null);
    const next = [...files];
    for (const file of Array.from(list)) {
      if (!ACCEPTED.includes(file.type)) {
        setError("Photos must be JPEG, PNG or WebP.");
        continue;
      }
      if (file.size > MAX_FILE_MB * 1024 * 1024) {
        setError(`Each photo must be under ${MAX_FILE_MB} MB.`);
        continue;
      }
      if (next.length >= MAX_PHOTOS) {
        setError(`Maximum ${MAX_PHOTOS} photos.`);
        break;
      }
      next.push(file);
    }
    setFiles(next);
  }

  /** Runs plate detection over stored originals, then moves to the blur step. */
  async function proceedToBlur(input: { path: string; previewUrl: string }[]) {
    setBusy("Checking for number plates...");
    const res = await fetch("/api/plates/detect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paths: input.map((p) => p.path) }),
    });
    const body = res.ok
      ? ((await res.json()) as {
          detectionEnabled: boolean;
          boxes: Record<string, EditorBox[]>;
        })
      : { detectionEnabled: false, boxes: {} };

    setDetectionEnabled(body.detectionEnabled);
    setPhotos(
      input.map((p) => ({
        path: p.path,
        previewUrl: p.previewUrl,
        boxes: body.boxes[p.path] ?? [],
      }))
    );
    // New batch of photos: force the plate-cover gate to be reconfirmed.
    setPlatesConfirmed(false);
    setStep("blur");
  }

  async function uploadAndDetect() {
    if (files.length < MIN_PHOTOS) {
      setError(`Add at least ${MIN_PHOTOS} photos.`);
      return;
    }
    setError(null);
    setBusy("Uploading photos...");
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Session expired. Sign in again.");

      const batchId = crypto.randomUUID();
      const input: { path: string; previewUrl: string }[] = [];
      for (let i = 0; i < files.length; i++) {
        setBusy(`Uploading photo ${i + 1} of ${files.length}...`);
        const ext = files[i].type === "image/png" ? "png" : files[i].type === "image/webp" ? "webp" : "jpg";
        const path = `${user.id}/${batchId}/original/${String(i + 1).padStart(2, "0")}.${ext}`;
        const { error: upError } = await supabase.storage
          .from("uploads")
          .upload(path, files[i], { contentType: files[i].type });
        if (upError) throw new Error(`Upload failed: ${upError.message}`);
        input.push({ path, previewUrl: previews[i] });
      }
      await proceedToBlur(input);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(null);
    }
  }

  async function importFromListing() {
    const url = listingUrl.trim();
    if (!url) {
      setError("Paste a car listing URL.");
      return;
    }
    setError(null);
    setBusy("Reading the listing...");
    try {
      const res = await fetch("/api/listings/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const body = (await res.json()) as {
        photos?: { path: string; previewUrl: string }[];
        error?: string;
      };
      if (!res.ok || !body.photos) {
        throw new Error(body.error ?? "Could not import that listing.");
      }
      if (body.photos.length < MIN_PHOTOS) {
        setError(
          `Only ${body.photos.length} photo${body.photos.length === 1 ? "" : "s"} found on that page. Try the direct dealer listing, or upload photos.`
        );
        setBusy(null);
        return;
      }
      await proceedToBlur(body.photos.slice(0, MAX_PHOTOS));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not import that listing.");
    } finally {
      setBusy(null);
    }
  }

  async function submit() {
    setBusy("Submitting your video...");
    setError(null);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originalPaths: photos.map((p) => p.path),
          blurBoxes: Object.fromEntries(photos.map((p) => [p.path, p.boxes])),
          preset,
          durationS,
        }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(body.error ?? "Could not create the video.");
      }
      router.push("/app");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the video.");
      setBusy(null);
    }
  }

  const stepIndex = step === "upload" ? 0 : step === "blur" ? 1 : 2;

  return (
    <div>
      <ol className="flex gap-2 text-xs font-semibold">
        {["Photos", "Plate check", "Style"].map((label, i) => (
          <li
            key={label}
            className={`rounded-full px-3 py-1.5 ${
              i === stepIndex
                ? "bg-accent text-white"
                : i < stepIndex
                  ? "bg-white/10 text-primary"
                  : "bg-white/5 text-secondary"
            }`}
          >
            {i + 1}. {label}
          </li>
        ))}
      </ol>

      {error && (
        <p className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </p>
      )}

      {step === "upload" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
          <div>
            <div className="mb-5 flex gap-2 text-sm font-bold">
              <button
                type="button"
                onClick={() => setMode("upload")}
                className={`rounded-full px-4 py-2 transition ${
                  mode === "upload"
                    ? "bg-accent text-white"
                    : "bg-white/5 text-secondary hover:text-primary"
                }`}
              >
                Upload photos
              </button>
              <button
                type="button"
                onClick={() => setMode("import")}
                className={`rounded-full px-4 py-2 transition ${
                  mode === "import"
                    ? "bg-accent text-white"
                    : "bg-white/5 text-secondary hover:text-primary"
                }`}
              >
                Import from a listing
              </button>
            </div>

            {mode === "import" && (
              <div className="rounded-xl border-2 border-dashed border-white/15 p-6">
                <p className="text-lg font-semibold text-primary">
                  Paste a car listing URL
                </p>
                <p className="mt-1 text-sm text-secondary">
                  Works best with a dealer&apos;s own listing page. Big
                  marketplaces like carsales and Gumtree block automatic import,
                  so upload those photos instead.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <input
                    type="url"
                    value={listingUrl}
                    onChange={(e) => setListingUrl(e.target.value)}
                    placeholder="https://yourdealership.com.au/stock/..."
                    className="min-w-0 flex-1 rounded-lg border border-white/10 bg-carbon px-4 py-2.5 text-primary outline-none placeholder:text-secondary/50 focus:border-accent"
                  />
                  <button
                    type="button"
                    disabled={busy !== null || listingUrl.trim().length === 0}
                    onClick={importFromListing}
                    className="rounded-lg bg-accent px-5 py-2.5 font-bold text-white transition hover:brightness-110 disabled:opacity-50"
                  >
                    {busy ?? "Import photos"}
                  </button>
                </div>
                <p className="mt-3 text-xs text-secondary/70">
                  You review every photo and its plate blur before anything
                  renders.
                </p>
              </div>
            )}

            {mode === "upload" && (
            <>
            <label className="block cursor-pointer rounded-xl border-2 border-dashed border-white/15 p-10 text-center transition hover:border-accent/60">
              <input
                type="file"
                multiple
                accept={ACCEPTED.join(",")}
                className="hidden"
                onChange={(e) => pickFiles(e.target.files)}
              />
              <p className="text-lg font-semibold text-primary">
                Add {MIN_PHOTOS} to {MAX_PHOTOS} photos
              </p>
              <p className="mt-1 text-sm text-secondary">
                JPEG, PNG or WebP, up to {MAX_FILE_MB} MB each. Click to browse.
              </p>
            </label>

            {files.length > 0 && (
              <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
                {files.map((file, i) => (
                  <div key={i} className="group relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previews[i]}
                      alt={`Photo ${i + 1}`}
                      className="aspect-[4/3] w-full rounded-lg object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFiles(files.filter((_, idx) => idx !== i))
                      }
                      className="absolute right-1.5 top-1.5 rounded-full bg-black/70 px-2 py-0.5 text-xs font-bold text-white opacity-0 transition group-hover:opacity-100"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 flex items-center justify-between">
              <p className="text-sm text-secondary">
                {files.length} of {MIN_PHOTOS}-{MAX_PHOTOS} photos
              </p>
              <button
                type="button"
                disabled={busy !== null || files.length < MIN_PHOTOS}
                onClick={uploadAndDetect}
                className="rounded-lg bg-accent px-5 py-2.5 font-bold text-white transition hover:brightness-110 disabled:opacity-50"
              >
                {busy ?? "Continue"}
              </button>
            </div>
            </>
            )}
          </div>

          <aside className="h-fit rounded-xl bg-surface p-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-secondary">
              Shot checklist
            </h3>
            <ul className="mt-3 space-y-3">
              {CHECKLIST.map((item) => (
                <li key={item.label} className="text-sm">
                  <span className="font-semibold text-primary">{item.label}</span>
                  <span className="block text-xs text-secondary">{item.hint}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-white/10 pt-3 text-xs text-secondary">
              Good light, whole car in frame, no people in shot.
            </p>
          </aside>
        </div>
      )}

      {step === "blur" && (
        <div className="mt-6">
          <div className="rounded-xl border border-accent/40 bg-accent/10 p-4 text-sm">
            <p className="font-semibold text-primary">
              Cover every visible number plate before you continue.
            </p>
            <p className="mt-1 text-secondary">
              {detectionEnabled
                ? "We pre-boxed the plates we found. Drag to adjust, resize from the corner, or add a box if we missed one."
                : "Drag a blur box over each visible plate. Resize from the corner handle."}{" "}
              The blur is burned into the photos before rendering.
            </p>
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {photos.map((photo, i) => (
              <div key={photo.path} className="rounded-xl bg-surface p-4">
                <p className="mb-2 text-xs font-semibold text-secondary">
                  Photo {i + 1} of {photos.length}
                  {photo.boxes.length > 0 &&
                    ` - ${photo.boxes.length} blur box${photo.boxes.length > 1 ? "es" : ""}`}
                </p>
                <BlurEditor
                  imageUrl={photo.previewUrl}
                  boxes={photo.boxes}
                  onChange={(boxes) =>
                    setPhotos((prev) =>
                      prev.map((p, idx) => (idx === i ? { ...p, boxes } : p))
                    )
                  }
                />
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep("upload")}
              className="rounded-lg border border-white/15 px-4 py-2.5 font-semibold text-secondary transition hover:text-primary"
            >
              Back
            </button>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-secondary">
                <input
                  type="checkbox"
                  checked={platesConfirmed}
                  onChange={(e) => setPlatesConfirmed(e.target.checked)}
                  className="h-4 w-4 accent-[#FF5C1A]"
                />
                All visible plates are covered
              </label>
              <button
                type="button"
                disabled={!platesConfirmed}
                onClick={() => setStep("settings")}
                className="rounded-lg bg-accent px-5 py-2.5 font-bold text-white transition hover:brightness-110 disabled:opacity-50"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {step === "settings" && (
        <div className="mt-6">
          <h2 className="text-lg font-semibold text-primary">Camera move</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPreset(p.id)}
                className={`rounded-xl border p-5 text-left transition ${
                  preset === p.id
                    ? "border-accent bg-accent/10"
                    : "border-white/10 bg-surface hover:border-white/25"
                }`}
              >
                <p className="font-bold text-primary">{p.label}</p>
                <p className="mt-1 text-sm text-secondary">{p.description}</p>
              </button>
            ))}
          </div>

          <h2 className="mt-8 text-lg font-semibold text-primary">Length</h2>
          <div className="mt-3 flex gap-3">
            {DURATIONS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDurationS(d)}
                className={`rounded-xl border px-6 py-3 font-bold transition ${
                  durationS === d
                    ? "border-accent bg-accent/10 text-primary"
                    : "border-white/10 bg-surface text-secondary hover:border-white/25"
                }`}
              >
                {d} seconds
              </button>
            ))}
          </div>

          <div className="mt-8 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep("blur")}
              className="rounded-lg border border-white/15 px-4 py-2.5 font-semibold text-secondary transition hover:text-primary"
            >
              Back
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={submit}
              className="rounded-lg bg-accent px-6 py-3 font-bold text-white transition hover:brightness-110 disabled:opacity-50"
            >
              {busy ?? "Create video (uses 1 from your quota)"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
