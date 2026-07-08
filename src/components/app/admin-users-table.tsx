"use client";

import { useMemo, useState } from "react";

export interface AdminUserRow {
  id: string;
  email: string;
  name: string | null;
  isAdmin: boolean;
  plan: string | null;
  quota: number | null;
  used: number | null;
  joined: string;
  paying: boolean;
}

const AVATAR_COLORS = [
  "bg-orange-600",
  "bg-emerald-600",
  "bg-sky-600",
  "bg-violet-600",
  "bg-rose-600",
  "bg-amber-600",
];

function avatarColor(id: string) {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function initials(user: AdminUserRow) {
  const source = user.name?.trim() || user.email;
  const parts = source.split(/[\s.@_-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export function AdminUsersTable({
  users: initialUsers,
  selfId,
}: {
  users: AdminUserRow[];
  selfId: string;
}) {
  const [users, setUsers] = useState(initialUsers);
  const [tab, setTab] = useState<"paying" | "all">("all");
  const [query, setQuery] = useState("");
  const [grantDrafts, setGrantDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const payingCount = useMemo(() => users.filter((u) => u.paying).length, [users]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (tab === "paying" && !u.paying) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        (u.name ?? "").toLowerCase().includes(q)
      );
    });
  }, [users, tab, query]);

  async function post(body: Record<string, unknown>) {
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      error?: string;
      quota?: number;
      used?: number;
    };
    if (!res.ok) throw new Error(json.error ?? "Request failed");
    return json;
  }

  async function toggleAdmin(user: AdminUserRow) {
    setBusy(user.id);
    setError(null);
    try {
      await post({ action: "set_admin", userId: user.id, value: !user.isAdmin });
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, isAdmin: !user.isAdmin } : u))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(null);
    }
  }

  async function grant(user: AdminUserRow) {
    const amount = Number(grantDrafts[user.id]);
    if (!Number.isInteger(amount) || amount < 1) {
      setError("Grant amount must be a whole number of videos.");
      return;
    }
    setBusy(user.id);
    setError(null);
    try {
      const result = await post({ action: "grant_videos", userId: user.id, amount });
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id
            ? { ...u, quota: result.quota ?? u.quota, used: result.used ?? u.used }
            : u
        )
      );
      setGrantDrafts((prev) => ({ ...prev, [user.id]: "" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Grant failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="overflow-hidden rounded-xl bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab("paying")}
            className={`rounded-full px-3 py-1.5 transition ${
              tab === "paying"
                ? "bg-accent/15 text-accent"
                : "text-secondary hover:text-primary"
            }`}
          >
            Paying ({payingCount})
          </button>
          <button
            type="button"
            onClick={() => setTab("all")}
            className={`rounded-full px-3 py-1.5 transition ${
              tab === "all"
                ? "bg-accent/15 text-accent"
                : "text-secondary hover:text-primary"
            }`}
          >
            All ({users.length})
          </button>
        </div>
        <input
          type="search"
          placeholder="Search name or email..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-56 rounded-lg border border-white/10 bg-carbon px-3 py-1.5 text-sm text-primary outline-none placeholder:text-secondary/50 focus:border-accent"
        />
      </div>

      {error && (
        <p className="border-b border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-400">
          {error}
        </p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs uppercase tracking-wide text-secondary">
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Plan</th>
              <th className="px-4 py-3">Videos</th>
              <th className="px-4 py-3">Grant</th>
              <th className="px-4 py-3">Admin</th>
              <th className="px-4 py-3">Joined</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-secondary">
                  No users match.
                </td>
              </tr>
            )}
            {visible.map((user) => (
              <tr key={user.id} className="border-b border-white/5 last:border-0">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${avatarColor(user.id)}`}
                    >
                      {initials(user)}
                    </span>
                    <span>
                      <span className="block font-semibold text-primary">
                        {user.name ?? user.email.split("@")[0]}
                      </span>
                      <span className="block text-xs text-secondary">
                        {user.email}
                      </span>
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  {user.isAdmin ? (
                    <span className="rounded-full bg-accent/15 px-2.5 py-1 text-xs font-bold text-accent">
                      Admin
                    </span>
                  ) : user.plan ? (
                    <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-primary">
                      {user.plan}
                    </span>
                  ) : (
                    <span className="text-xs text-secondary/60">None</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {user.isAdmin ? (
                    <span className="text-xs font-semibold text-accent">
                      Unlimited
                    </span>
                  ) : user.quota !== null ? (
                    <span>
                      <span className="font-bold text-primary">
                        {Math.max(0, user.quota - (user.used ?? 0))}
                      </span>
                      <span className="block text-xs text-secondary">
                        of {user.quota} · {user.used ?? 0} used
                      </span>
                    </span>
                  ) : (
                    <span className="text-xs text-secondary/60">No period</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={500}
                      placeholder="+10"
                      value={grantDrafts[user.id] ?? ""}
                      onChange={(e) =>
                        setGrantDrafts((prev) => ({
                          ...prev,
                          [user.id]: e.target.value,
                        }))
                      }
                      className="w-16 rounded-lg border border-white/10 bg-carbon px-2 py-1.5 text-sm text-primary outline-none placeholder:text-secondary/40 focus:border-accent"
                    />
                    <button
                      type="button"
                      disabled={busy === user.id || !grantDrafts[user.id]}
                      onClick={() => grant(user)}
                      title="Grant extra videos this period"
                      className="rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-bold text-secondary transition hover:border-accent hover:text-accent disabled:opacity-40"
                    >
                      Grant
                    </button>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={user.isAdmin}
                    disabled={busy === user.id || user.id === selfId}
                    onClick={() => toggleAdmin(user)}
                    title={
                      user.id === selfId
                        ? "You cannot change your own admin access"
                        : user.isAdmin
                          ? "Revoke admin"
                          : "Make admin"
                    }
                    className={`relative h-6 w-11 rounded-full transition disabled:opacity-40 ${
                      user.isAdmin ? "bg-accent" : "bg-white/15"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                        user.isAdmin ? "left-[22px]" : "left-0.5"
                      }`}
                    />
                  </button>
                </td>
                <td className="px-4 py-3 text-secondary">
                  {new Date(user.joined).toLocaleDateString("en-AU", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
