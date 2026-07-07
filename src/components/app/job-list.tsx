"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PRESETS } from "@/lib/prompts/prompt-blocks";

interface JobRow {
  id: string;
  status:
    | "created"
    | "preprocessing"
    | "queued"
    | "rendering"
    | "complete"
    | "failed";
  preset: string;
  duration_s: number;
  output_path: string | null;
  error: string | null;
  created_at: string;
}

const STATUS_LABEL: Record<JobRow["status"], string> = {
  created: "Created",
  preprocessing: "Preparing photos",
  queued: "Queued",
  rendering: "Rendering",
  complete: "Ready",
  failed: "Failed",
};

const STATUS_STYLE: Record<JobRow["status"], string> = {
  created: "bg-white/10 text-secondary",
  preprocessing: "bg-white/10 text-secondary",
  queued: "bg-white/10 text-secondary",
  rendering: "bg-accent/20 text-accent",
  complete: "bg-emerald-500/15 text-emerald-400",
  failed: "bg-red-500/15 text-red-400",
};

const ACTIVE_STATUSES = new Set(["created", "preprocessing", "queued", "rendering"]);

function presetLabel(preset: string) {
  return PRESETS.find((p) => p.id === preset)?.label ?? preset;
}

/** Polls while any job is active, so provider progress flows into the UI. */
export function JobList() {
  const [jobs, setJobs] = useState<JobRow[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function tick() {
      try {
        const res = await fetch("/api/jobs");
        if (!res.ok || cancelled) return;
        const body = (await res.json()) as { jobs: JobRow[] };
        if (cancelled) return;
        setJobs(body.jobs);
        if (body.jobs.some((j) => ACTIVE_STATUSES.has(j.status))) {
          timer = setTimeout(tick, 5000);
        }
      } catch {
        // transient network error; next mount or action retries
      }
    }

    timer = setTimeout(tick, 0);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (jobs === null) {
    return <p className="mt-4 text-sm text-secondary">Loading your videos...</p>;
  }

  if (jobs.length === 0) {
    return (
      <div className="mt-4 rounded-xl border border-dashed border-white/15 p-10 text-center">
        <p className="text-lg font-semibold text-primary">
          No videos yet
        </p>
        <p className="mx-auto mt-2 max-w-md text-sm text-secondary">
          Grab 6 to 12 photos of the next car on your lot and turn them into a
          walkaround video buyers actually watch.
        </p>
        <Link
          href="/app/new"
          className="mt-4 inline-block rounded-lg bg-accent px-5 py-2.5 font-bold text-white"
        >
          Make your first video
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-4 overflow-hidden rounded-xl bg-surface">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-white/10 text-xs uppercase tracking-wide text-secondary">
            <th className="px-4 py-3">Created</th>
            <th className="px-4 py-3">Shot</th>
            <th className="px-4 py-3">Length</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Video</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <tr key={job.id} className="border-b border-white/5 last:border-0">
              <td className="px-4 py-3 text-secondary">
                {new Date(job.created_at).toLocaleString("en-AU", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </td>
              <td className="px-4 py-3 font-medium text-primary">
                {presetLabel(job.preset)}
              </td>
              <td className="px-4 py-3 text-secondary">{job.duration_s}s</td>
              <td className="px-4 py-3">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[job.status]}`}
                >
                  {ACTIVE_STATUSES.has(job.status) && (
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                  )}
                  {STATUS_LABEL[job.status]}
                </span>
                {job.status === "failed" && job.error && (
                  <p className="mt-1 max-w-xs text-xs text-secondary">
                    {job.error} Your video allowance was not used.
                  </p>
                )}
              </td>
              <td className="px-4 py-3 text-right">
                {job.status === "complete" ? (
                  <a
                    href={`/api/jobs/${job.id}/download`}
                    className="rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Download
                  </a>
                ) : (
                  <span className="text-xs text-secondary">
                    {ACTIVE_STATUSES.has(job.status) ? "In progress" : "-"}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
