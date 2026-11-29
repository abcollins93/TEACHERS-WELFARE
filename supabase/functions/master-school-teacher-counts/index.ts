import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};

const respond = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

const normalize = (value: unknown) => String(value ?? "").trim().toUpperCase();

function secretFromJson(name: string): string {
  const raw = Deno.env.get(name);
  if (!raw) return "";
  try {
    const parsed = JSON.parse(raw);
    return String(parsed.default || "");
  } catch {
    return "";
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return respond({ error: "POST required." }, 405);

  const url = Deno.env.get("SUPABASE_URL") || "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || secretFromJson("SUPABASE_PUBLISHABLE_KEYS");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || secretFromJson("SUPABASE_SECRET_KEYS");
  const authorization = req.headers.get("Authorization") || "";
  if (!url || !anonKey || !serviceKey) return respond({ code: "CONFIG_MISSING", error: "Server configuration is incomplete." }, 500);
  if (!authorization.startsWith("Bearer ")) return respond({ code: "AUTH_REQUIRED", error: "Sign in required." }, 401);

  const token = authorization.slice(7);
  const caller = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const { data: authData, error: authError } = await caller.auth.getUser(token);
    if (authError || !authData.user) return respond({ code: "AUTH_INVALID", error: "Your session is invalid or expired. Sign in again." }, 401);

    // Authorize exclusively from the server-controlled platform grant.
    const { data: grant, error: grantError } = await admin
      .from("platform_super_admins")
      .select("user_id")
      .eq("user_id", authData.user.id)
      .eq("active", true)
      .maybeSingle();
    if (grantError) return respond({ code: "SUPER_ADMIN_CHECK_FAILED", error: "Master Super Admin authorization could not be verified." }, 500);
    if (!grant) return respond({ code: "SUPER_ADMIN_REQUIRED", error: "Active Master Super Admin access is required." }, 403);

    const { data: directorySchools, error: directoryError } = await admin
      .from("platform_schools")
      .select("id,name,school_code,status,operational_school_id")
      .order("created_at", { ascending: false });
    if (directoryError) return respond({ code: "DIRECTORY_READ_FAILED", error: "The school directory could not be loaded." }, 500);

    const { data: operationalSchools, error: schoolsError } = await admin
      .from("schools")
      .select("id,school_code,name");
    if (schoolsError) return respond({ code: "OPERATIONAL_SCHOOLS_READ_FAILED", error: "Operational school mappings could not be verified." }, 500);

    const byId = new Map((operationalSchools || []).map((school) => [String(school.id), school]));
    const byCode = new Map<string, Array<Record<string, unknown>>>();
    for (const school of operationalSchools || []) {
      const code = normalize(school.school_code);
      if (!code) continue;
      const matches = byCode.get(code) || [];
      matches.push(school);
      byCode.set(code, matches);
    }

    const results = [];
    for (const directorySchool of directorySchools || []) {
      const operationalId = String(directorySchool.operational_school_id || "");
      const directoryCode = normalize(directorySchool.school_code);
      const idMatch = operationalId ? byId.get(operationalId) || null : null;
      const codeMatches = directoryCode ? byCode.get(directoryCode) || [] : [];
      const codeMatch = codeMatches.length === 1 ? codeMatches[0] : null;

      // If both keys exist, they must resolve to the same operational school.
      if (idMatch && codeMatch && String(idMatch.id) !== String(codeMatch.id)) {
        return respond({ code: "SCHOOL_MAPPING_CONFLICT", error: `Conflicting operational-school mapping for ${directorySchool.school_code}.` }, 409);
      }
      const operationalSchool = idMatch || codeMatch;
      if (!operationalSchool) {
        return respond({ code: "SCHOOL_MAPPING_NOT_FOUND", error: `No unique operational-school mapping exists for ${directorySchool.school_code}.` }, 409);
      }
      if (normalize(operationalSchool.school_code) !== directoryCode) {
        return respond({ code: "SCHOOL_CODE_MISMATCH", error: `School-code verification failed for ${directorySchool.school_code}.` }, 409);
      }

      // Exact head count executes with the server-held service role, not the
      // browser's tenant-scoped JWT. Only aggregate counts leave this function.
      const { count, error: countError } = await admin
        .from("teachers")
        .select("id", { count: "exact", head: true })
        .eq("school_id", String(operationalSchool.id));
      if (countError || count === null || count === undefined || !Number.isInteger(Number(count))) {
        return respond({ code: "TEACHER_COUNT_FAILED", error: `Teacher count could not be verified for ${directorySchool.school_code}.` }, 500);
      }
      results.push({
        platform_school_id: String(directorySchool.id),
        operational_school_id: String(operationalSchool.id),
        school_id: String(operationalSchool.id),
        school_code: normalize(directorySchool.school_code),
        teacher_count: Number(count),
      });
    }

    return respond({ schools: results });
  } catch (error) {
    console.error("Master school teacher count request failed:", error instanceof Error ? error.message : "Unknown error");
    return respond({ code: "INTERNAL_ERROR", error: "Teacher counts could not be retrieved securely." }, 500);
  }
});
