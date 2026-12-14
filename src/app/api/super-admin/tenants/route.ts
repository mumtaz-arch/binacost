import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function cleanEnv(val: string | undefined): string {
  return (val ?? "").replace(/[^\x20-\x7E]/g, "").trim();
}

const DEFAULT_SUPER_ADMIN_EMAIL = "mumtaz.ntt@gmail.com";

async function authorizeSuperAdmin(request: NextRequest) {
  const supabaseUrl = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const serviceRoleKey = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const superAdminEmail = (
    cleanEnv(process.env.SUPER_ADMIN_EMAIL) || DEFAULT_SUPER_ADMIN_EMAIL
  ).toLowerCase();

  if (!supabaseUrl || !serviceRoleKey) {
    return { error: NextResponse.json({ error: "Konfigurasi server belum lengkap." }, { status: 500 }) };
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) {
    return { error: NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 }) };
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const {
    data: { user },
    error: authErr,
  } = await admin.auth.getUser(token);

  if (authErr || !user) {
    return { error: NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 }) };
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("is_super_admin")
    .eq("id", user.id)
    .maybeSingle();

  const isAllowed =
    Boolean(profile?.is_super_admin) ||
    (user.email ?? "").toLowerCase() === superAdminEmail;

  if (!isAllowed) {
    return {
      error: NextResponse.json(
        { error: "Akses ditolak. Halaman ini khusus Super Admin platform." },
        { status: 403 }
      ),
    };
  }

  return { admin };
}

export async function GET(request: NextRequest) {
  const auth = await authorizeSuperAdmin(request);
  if ("error" in auth) return auth.error;
  const { admin } = auth;

  const [compRes, profRes, projRes, expRes, prgRes] = await Promise.all([
    admin.from("companies").select("*").order("created_at", { ascending: false }),
    admin.from("profiles").select("id, company_id, full_name, email, created_at"),
    admin.from("projects").select("id, company_id"),
    admin.from("expenses").select("id, company_id"),
    admin.from("progress_reports").select("id, company_id"),
  ]);

  if (compRes.error) {
    return NextResponse.json({ error: compRes.error.message }, { status: 500 });
  }

  const profiles = profRes.data ?? [];
  const projects = projRes.data ?? [];
  const expenses = expRes.data ?? [];
  const progress = prgRes.data ?? [];

  const tenants = (compRes.data ?? []).map((c) => {
    const companyMembers = profiles.filter((p) => p.company_id === c.id);
    const owner = companyMembers[0];
    const diffMs = new Date(c.trial_ends_at).getTime() - Date.now();
    const trialDaysLeft = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

    return {
      id: c.id as string,
      name: c.name as string,
      planStatus: c.plan_status as "pilot" | "active" | "expired",
      trialEndsAt: c.trial_ends_at as string,
      trialDaysLeft,
      createdAt: c.created_at as string,
      ownerName: owner?.full_name ?? "-",
      ownerEmail: owner?.email ?? "-",
      memberCount: companyMembers.length,
      projectCount: projects.filter((p) => p.company_id === c.id).length,
      expenseCount: expenses.filter((e) => e.company_id === c.id).length,
      progressCount: progress.filter((r) => r.company_id === c.id).length,
    };
  });

  return NextResponse.json({ tenants });
}

export async function PATCH(request: NextRequest) {
  const auth = await authorizeSuperAdmin(request);
  if ("error" in auth) return auth.error;
  const { admin } = auth;

  let body: { companyId?: string; action?: "activate" | "extend_pilot_30" | "expire" };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body tidak valid." }, { status: 400 });
  }

  const { companyId, action } = body;
  if (!companyId || !action) {
    return NextResponse.json({ error: "companyId dan action wajib diisi." }, { status: 400 });
  }

  let updatePayload: Record<string, string>;
  if (action === "activate") {
    updatePayload = { plan_status: "active" };
  } else if (action === "extend_pilot_30") {
    const nextEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    updatePayload = { plan_status: "pilot", trial_ends_at: nextEnd };
  } else if (action === "expire") {
    updatePayload = { plan_status: "expired" };
  } else {
    return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
  }

  const { error } = await admin
    .from("companies")
    .update(updatePayload)
    .eq("id", companyId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
