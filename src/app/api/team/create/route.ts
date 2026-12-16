import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function cleanEnv(val: string | undefined): string {
  return (val ?? "").replace(/[^\x20-\x7E]/g, "").trim();
}

export async function POST(request: NextRequest) {
  const supabaseUrl = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const serviceRoleKey = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY);

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      { error: "Konfigurasi server (SUPABASE_SERVICE_ROLE_KEY) belum tersedia." },
      { status: 500 }
    );
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) {
    return NextResponse.json({ error: "Sesi login tidak ditemukan." }, { status: 401 });
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Verify caller identity
  const {
    data: { user: caller },
    error: authErr,
  } = await admin.auth.getUser(token);
  if (authErr || !caller) {
    return NextResponse.json({ error: "Sesi tidak valid. Silakan login ulang." }, { status: 401 });
  }

  // 2. Verify caller profile, company status, and can_manage_team permission
  const { data: callerProfile, error: profErr } = await admin
    .from("profiles")
    .select("company_id, role_group_id")
    .eq("id", caller.id)
    .single();

  if (profErr || !callerProfile) {
    return NextResponse.json({ error: "Profil pengguna tidak ditemukan." }, { status: 403 });
  }

  const [{ data: callerRole }, { data: company }] = await Promise.all([
    admin
      .from("role_groups")
      .select("can_manage_team")
      .eq("id", callerProfile.role_group_id)
      .single(),
    admin
      .from("companies")
      .select("plan_status, trial_ends_at")
      .eq("id", callerProfile.company_id)
      .single(),
  ]);

  if (!callerRole?.can_manage_team) {
    return NextResponse.json(
      { error: "Role Anda tidak memiliki izin untuk menambah anggota tim." },
      { status: 403 }
    );
  }

  const isWritable =
    company?.plan_status === "active" ||
    (company?.plan_status === "pilot" &&
      new Date(company.trial_ends_at).getTime() > Date.now());

  if (!isWritable) {
    return NextResponse.json(
      { error: "Masa pilot workspace berakhir. Aktifkan langganan untuk menambah anggota." },
      { status: 403 }
    );
  }

  // 3. Parse & validate payload
  let body: { fullName?: string; email?: string; password?: string; roleGroupId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 });
  }

  const fullName = (body.fullName ?? "").trim();
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  const roleGroupId = (body.roleGroupId ?? "").trim();

  if (!fullName || fullName.length > 100) {
    return NextResponse.json({ error: "Nama lengkap wajib diisi (maks 100 karakter)." }, { status: 400 });
  }
  if (!/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(email) || email.length > 150) {
    return NextResponse.json(
      { error: "Format email tidak valid. Gunakan domain lengkap seperti nama@gmail.com atau nama@perusahaan.co.id." },
      { status: 400 }
    );
  }
  if (password.length < 6 || password.length > 72) {
    return NextResponse.json({ error: "Kata sandi harus 6 sampai 72 karakter." }, { status: 400 });
  }
  if (!/^[0-9a-f-]{36}$/i.test(roleGroupId)) {
    return NextResponse.json({ error: "Format role group tidak valid." }, { status: 400 });
  }

  // 4. Verify target role belongs to the same company
  const { data: targetRole } = await admin
    .from("role_groups")
    .select("id")
    .eq("id", roleGroupId)
    .eq("company_id", callerProfile.company_id)
    .maybeSingle();

  if (!targetRole) {
    return NextResponse.json({ error: "Role group tidak valid untuk workspace ini." }, { status: 400 });
  }

  // 5. Create Supabase Auth user (auto-confirmed so staff can log in immediately)
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (createErr || !created.user) {
    return NextResponse.json(
      { error: createErr?.message ?? "Gagal membuat akun pengguna (email mungkin sudah terdaftar)." },
      { status: 400 }
    );
  }

  // 6. Attach profile to caller's company & chosen role group
  const { error: insertProfErr } = await admin.from("profiles").insert({
    id: created.user.id,
    company_id: callerProfile.company_id,
    role_group_id: roleGroupId,
    full_name: fullName,
    email,
  });

  if (insertProfErr) {
    // Rollback auth user if profile insert fails
    await admin.auth.admin.deleteUser(created.user.id);
    return NextResponse.json(
      { error: "Gagal menghubungkan akun ke workspace perusahaan." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      member: {
        id: created.user.id,
        fullName,
        email,
        roleGroupId,
      },
    },
    { status: 201 }
  );
}
