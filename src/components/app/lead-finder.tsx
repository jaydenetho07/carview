"use client";

import { useEffect, useState } from "react";

interface SearchLead {
  name: string;
  address: string | null;
  suburb: string | null;
  state: string | null;
  postcode: string | null;
  phone: string | null;
  website: string | null;
  score: number;
  scoreReasons: string[];
  source: string;
  sourceRef: string;
  alreadySaved: boolean;
}

interface SavedLead {
  id: string;
  name: string;
  address: string | null;
  suburb: string | null;
  state: string | null;
  postcode: string | null;
  phone: string | null;
  website: string | null;
  score: number;
  score_reasons: string[];
  status: LeadStatus;
  source: string;
  source_ref: string;
  created_at: string;
}

type LeadStatus = "new" | "contacted" | "replied" | "won" | "lost";

const STATUSES: LeadStatus[] = ["new", "contacted", "replied", "won", "lost"];

const STATUS_LABEL: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  replied: "Replied",
  won: "Won",
  lost: "Lost",
};

function ScoreRing({ score }: { score: number }) {
  const r = 15.5;
  const c = 2 * Math.PI * r;
  const tone =
    score >= 70 ? "text-accent" : score >= 50 ? "text-amber-400" : "text-secondary";
  return (
    <span className={`relative inline-flex h-10 w-10 items-center justify-center ${tone}`}>
      <svg viewBox="0 0 36 36" className="h-10 w-10 -rotate-90">
        <circle cx="18" cy="18" r={r} fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="3" />
        <circle
          cx="18"
          cy="18"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${(score / 100) * c} ${c}`}
        />
      </svg>
      <span className="absolute text-xs font-bold">{score}</span>
    </span>
  );
}

function leadLocation(lead: { suburb: string | null; state: string | null; postcode: string | null }) {
  return [lead.suburb, lead.state, lead.postcode].filter(Boolean).join(" ");
}

export function LeadFinder() {
  const [view, setView] = useState<"search" | "pipeline">("search");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<SearchLead[] | null>(null);
  const [saved, setSaved] = useState<SavedLead[]>([]);
  const [statusFilter, setStatusFilter] = useState<"all" | LeadStatus>("all");
  const [error, setError] = useState<string | null>(null);
  const [busyRefs, setBusyRefs] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/leads");
      if (!res.ok || cancelled) return;
      const body = (await res.json()) as { leads: SavedLead[] };
      if (!cancelled) setSaved(body.leads);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setSearching(true);
    setError(null);
    setResults(null);
    try {
      const res = await fetch("/api/leads/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const body = (await res.json()) as { leads?: SearchLead[]; error?: string };
      if (!res.ok || !body.leads) {
        throw new Error(body.error ?? "Search failed.");
      }
      setResults(body.leads);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setSearching(false);
    }
  }

  async function saveLead(lead: SearchLead) {
    const key = `${lead.source}:${lead.sourceRef}`;
    setBusyRefs((prev) => new Set(prev).add(key));
    setError(null);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(lead),
      });
      const body = (await res.json()) as {
        id?: string;
        status?: LeadStatus;
        error?: string;
      };
      if (!res.ok || !body.id) {
        throw new Error(body.error ?? "Could not save the lead.");
      }
      setResults((prev) =>
        prev?.map((l) =>
          l.source === lead.source && l.sourceRef === lead.sourceRef
            ? { ...l, alreadySaved: true }
            : l
        ) ?? null
      );
      // Build the pipeline row locally from the POST response instead of
      // refetching: concurrent saves would race and clobber newer state.
      setSaved((prev) => {
        if (prev.some((l) => l.id === body.id)) return prev;
        const row: SavedLead = {
          id: body.id!,
          name: lead.name,
          address: lead.address,
          suburb: lead.suburb,
          state: lead.state,
          postcode: lead.postcode,
          phone: lead.phone,
          website: lead.website,
          score: lead.score,
          score_reasons: lead.scoreReasons,
          status: body.status ?? "new",
          source: lead.source,
          source_ref: lead.sourceRef,
          created_at: new Date().toISOString(),
        };
        return [row, ...prev];
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the lead.");
    } finally {
      setBusyRefs((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  }

  async function setStatus(lead: SavedLead, status: LeadStatus) {
    const previous = lead.status;
    setSaved((prev) => prev.map((l) => (l.id === lead.id ? { ...l, status } : l)));
    const res = await fetch(`/api/leads/${lead.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      // Revert only if the row still shows the value THIS call set;
      // a newer change may have landed while this request was in flight.
      setSaved((prev) =>
        prev.map((l) =>
          l.id === lead.id && l.status === status ? { ...l, status: previous } : l
        )
      );
      setError("Could not update the lead status.");
    }
  }

  async function removeLead(lead: SavedLead) {
    setSaved((prev) => prev.filter((l) => l.id !== lead.id));
    const res = await fetch(`/api/leads/${lead.id}`, { method: "DELETE" });
    if (!res.ok) {
      setSaved((prev) => [lead, ...prev]);
      setError("Could not remove the lead.");
    }
  }

  function exportCsv() {
    const rows = [
      ["Name", "Address", "Suburb", "State", "Postcode", "Phone", "Website", "Score", "Status"],
      ...saved.map((l) => [
        l.name,
        l.address ?? "",
        l.suburb ?? "",
        l.state ?? "",
        l.postcode ?? "",
        l.phone ?? "",
        l.website ?? "",
        String(l.score),
        STATUS_LABEL[l.status],
      ]),
    ];
    // Lead fields come from public map data: quote cells AND neutralise
    // spreadsheet formula injection (cells starting with = + - @ tab CR).
    const sanitise = (cell: string) =>
      /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell;
    const csv = rows
      .map((r) => r.map((cell) => `"${sanitise(cell).replaceAll('"', '""')}"`).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "lapshot-leads.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const statusCounts = STATUSES.reduce(
    (acc, s) => ({ ...acc, [s]: saved.filter((l) => l.status === s).length }),
    {} as Record<LeadStatus, number>
  );
  const visibleSaved =
    statusFilter === "all" ? saved : saved.filter((l) => l.status === statusFilter);

  return (
    <div>
      {/* View tabs */}
      <div className="flex items-center gap-2 text-sm font-bold">
        <button
          type="button"
          onClick={() => setView("search")}
          className={`rounded-full px-4 py-2 transition ${
            view === "search" ? "bg-accent text-white" : "bg-white/5 text-secondary hover:text-primary"
          }`}
        >
          Find dealers
        </button>
        <button
          type="button"
          onClick={() => setView("pipeline")}
          className={`rounded-full px-4 py-2 transition ${
            view === "pipeline" ? "bg-accent text-white" : "bg-white/5 text-secondary hover:text-primary"
          }`}
        >
          My pipeline ({saved.length})
        </button>
      </div>

      {error && (
        <p className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </p>
      )}

      {view === "search" && (
        <div className="mt-6">
          <form onSubmit={search} className="panel flex flex-wrap items-center gap-3 rounded-2xl p-4">
            <input
              type="search"
              required
              minLength={2}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Suburb, postcode or town. Try "Parramatta" or "2260"'
              className="min-w-0 flex-1 rounded-lg border border-white/10 bg-carbon px-4 py-3 text-primary outline-none placeholder:text-secondary/50 focus:border-accent"
            />
            <button
              type="submit"
              disabled={searching}
              className="btn-glow rounded-full bg-accent px-6 py-3 font-bold text-white disabled:opacity-60"
            >
              {searching ? "Searching..." : "Find dealers"}
            </button>
          </form>

          {results === null && !searching && (
            <div className="mt-10 rounded-xl border border-dashed border-white/15 p-10 text-center">
              <p className="text-lg font-semibold text-primary">
                Every dealership in a suburb, with contact details and a pitch score
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-secondary">
                Search an area, save the yards worth pitching, and track your
                outreach from first call to won.
              </p>
            </div>
          )}

          {results !== null && results.length === 0 && (
            <p className="mt-8 text-center text-sm text-secondary">
              No dealerships found for that area. Try a nearby suburb or the postcode.
            </p>
          )}

          {results !== null && results.length > 0 && (
            <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {results.map((lead) => (
                <div key={`${lead.source}:${lead.sourceRef}`} className="panel flex flex-col rounded-2xl p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-lg font-bold text-primary">{lead.name}</h3>
                      <p className="mt-0.5 text-xs text-secondary">
                        {[lead.address, leadLocation(lead)].filter(Boolean).join(" · ") || "Address not listed"}
                      </p>
                    </div>
                    <span title={lead.scoreReasons.join("\n")}>
                      <ScoreRing score={lead.score} />
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    {lead.phone && (
                      <a href={`tel:${lead.phone}`} className="rounded-full bg-white/5 px-2.5 py-1 font-semibold text-secondary transition hover:text-primary">
                        {lead.phone}
                      </a>
                    )}
                    {lead.website && (
                      <a
                        href={lead.website}
                        target="_blank"
                        rel="noreferrer"
                        className="max-w-full truncate rounded-full bg-white/5 px-2.5 py-1 font-semibold text-secondary transition hover:text-primary"
                      >
                        {lead.website.replace(/^https?:\/\/(www\.)?/, "")}
                      </a>
                    )}
                    {!lead.phone && !lead.website && (
                      <span className="rounded-full bg-white/5 px-2.5 py-1 text-secondary/60">
                        No contact listed, door-knock territory
                      </span>
                    )}
                  </div>

                  <p className="mt-3 flex-1 text-xs leading-relaxed text-secondary/80">
                    {lead.scoreReasons[0]}
                  </p>

                  <button
                    type="button"
                    disabled={
                      lead.alreadySaved ||
                      busyRefs.has(`${lead.source}:${lead.sourceRef}`)
                    }
                    onClick={() => saveLead(lead)}
                    className={`mt-4 rounded-full px-4 py-2 text-sm font-bold transition ${
                      lead.alreadySaved
                        ? "border border-emerald-500/40 text-emerald-400"
                        : "bg-accent text-white hover:brightness-110 disabled:opacity-60"
                    }`}
                  >
                    {lead.alreadySaved
                      ? "In your pipeline"
                      : busyRefs.has(`${lead.source}:${lead.sourceRef}`)
                        ? "Saving..."
                        : "Save lead"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {view === "pipeline" && (
        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className={`rounded-full px-3 py-1.5 transition ${
                  statusFilter === "all" ? "bg-accent/15 text-accent" : "text-secondary hover:text-primary"
                }`}
              >
                All {saved.length}
              </button>
              {STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`rounded-full px-3 py-1.5 transition ${
                    statusFilter === s ? "bg-accent/15 text-accent" : "text-secondary hover:text-primary"
                  }`}
                >
                  {STATUS_LABEL[s]} {statusCounts[s]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={exportCsv}
              disabled={saved.length === 0}
              className="rounded-full border border-white/15 px-4 py-2 text-xs font-bold text-secondary transition hover:text-primary disabled:opacity-40"
            >
              Export CSV
            </button>
          </div>

          {visibleSaved.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-white/15 p-10 text-center">
              <p className="text-lg font-semibold text-primary">Nothing here yet</p>
              <p className="mx-auto mt-2 max-w-md text-sm text-secondary">
                Save dealerships from a search and work them through the pipeline.
              </p>
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto rounded-xl bg-surface">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs uppercase tracking-wide text-secondary">
                    <th className="px-4 py-3">Dealer</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {visibleSaved.map((lead) => (
                    <tr key={lead.id} className="border-b border-white/5 last:border-0">
                      <td className="px-4 py-3">
                        <span className="block font-semibold text-primary">{lead.name}</span>
                        <span className="block text-xs text-secondary">
                          {[lead.address, leadLocation(lead)].filter(Boolean).join(" · ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-secondary">
                        {lead.phone && <span className="block">{lead.phone}</span>}
                        {lead.website && (
                          <a href={lead.website} target="_blank" rel="noreferrer" className="block max-w-48 truncate text-accent">
                            {lead.website.replace(/^https?:\/\/(www\.)?/, "")}
                          </a>
                        )}
                        {!lead.phone && !lead.website && "None listed"}
                      </td>
                      <td className="px-4 py-3">
                        <span title={lead.score_reasons.join("\n")}>
                          <ScoreRing score={lead.score} />
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={lead.status}
                          onChange={(e) => setStatus(lead, e.target.value as LeadStatus)}
                          className="rounded-lg border border-white/10 bg-carbon px-2.5 py-1.5 text-xs font-semibold text-primary outline-none focus:border-accent"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {STATUS_LABEL[s]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => removeLead(lead)}
                          title="Remove lead"
                          className="rounded-lg px-2 py-1 text-xs font-bold text-secondary/60 transition hover:text-red-400"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
