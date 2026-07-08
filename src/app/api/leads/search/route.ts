import { NextResponse } from "next/server";
import { z } from "zod";
import { getLeadProvider } from "@/lib/leads";
import { scoreLead } from "@/lib/leads/score";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const bodySchema = z.object({
  query: z.string().trim().min(2).max(120),
});

/**
 * Searches the active provider for dealerships in an area, scores each
 * result, and flags the ones this user has already saved.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a suburb or postcode" }, { status: 400 });
  }

  const provider = getLeadProvider();
  let results;
  try {
    results = await provider.searchDealers({
      query: parsed.data.query,
      limit: 30,
    });
  } catch (err) {
    console.error("[leads] search failed:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "The lead search source is busy. Try again in a minute." },
      { status: 502 }
    );
  }

  // Clamp provider data to the save schema's caps so every result the
  // user sees is guaranteed savable (OSM tags can hold long multi-values).
  const clamp = (value: string | null, max: number) =>
    value ? value.slice(0, max) : value;
  const scored = results
    .map(scoreLead)
    .map((lead) => ({
      ...lead,
      name: lead.name.slice(0, 200),
      address: clamp(lead.address, 300),
      suburb: clamp(lead.suburb, 120),
      state: clamp(lead.state, 60),
      postcode: clamp(lead.postcode, 12),
      phone: clamp(lead.phone, 40),
      website: clamp(lead.website, 300),
    }))
    .sort((a, b) => b.score - a.score);

  const { data: saved, error: savedError } = await supabase
    .from("leads")
    .select("source, source_ref")
    .eq("user_id", user.id)
    .limit(1000);
  if (savedError) {
    console.error("[leads] saved-refs lookup failed:", savedError.message);
  }
  const savedRefs = new Set(
    (saved ?? []).map((s) => `${s.source}:${s.source_ref}`)
  );

  return NextResponse.json({
    provider: provider.name,
    leads: scored.map((lead) => ({
      ...lead,
      alreadySaved: savedRefs.has(`${lead.source}:${lead.sourceRef}`),
    })),
  });
}
