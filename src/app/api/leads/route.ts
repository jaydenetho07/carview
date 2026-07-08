import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/** Saved leads for the signed-in user, newest first. RLS scopes the query. */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const { data: leads, error } = await supabase
    .from("leads")
    .select(
      "id, name, address, suburb, state, postcode, phone, website, score, score_reasons, status, notes, source, source_ref, created_at"
    )
    .order("created_at", { ascending: false })
    // v1 works on the newest 1000; pagination is the fix if pipelines
    // outgrow this, not a bigger cap.
    .limit(1000);

  if (error) {
    return NextResponse.json({ error: "Could not load leads" }, { status: 500 });
  }
  return NextResponse.json({ leads });
}

const saveSchema = z.object({
  name: z.string().trim().min(1).max(200),
  address: z.string().max(300).nullable(),
  suburb: z.string().max(120).nullable(),
  state: z.string().max(60).nullable(),
  postcode: z.string().max(12).nullable(),
  phone: z.string().max(40).nullable(),
  website: z.string().max(300).nullable(),
  score: z.number().int().min(0).max(100),
  scoreReasons: z.array(z.string().max(200)).max(10),
  source: z.string().min(1).max(40),
  sourceRef: z.string().min(1).max(120),
});

/** Saves a search result into the user's pipeline. Idempotent per source ref. */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const parsed = saveSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid lead" }, { status: 400 });
  }
  const lead = parsed.data;

  const { data: row, error } = await supabase
    .from("leads")
    .upsert(
      {
        user_id: user.id,
        name: lead.name,
        address: lead.address,
        suburb: lead.suburb,
        state: lead.state,
        postcode: lead.postcode,
        phone: lead.phone,
        website: lead.website,
        score: lead.score,
        score_reasons: lead.scoreReasons,
        source: lead.source,
        source_ref: lead.sourceRef,
      },
      { onConflict: "user_id,source,source_ref" }
    )
    .select("id, status")
    .single();

  if (error || !row) {
    return NextResponse.json({ error: "Could not save the lead" }, { status: 500 });
  }
  return NextResponse.json({ id: row.id, status: row.status });
}
