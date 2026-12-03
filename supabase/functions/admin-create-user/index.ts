// Edge Function: admin-create-user
// Cria um usuário (secretaria/admin/cliente) com privilégio.
//
// Importante neste projeto (chaves de API no formato novo sb_secret_...):
//  - O service_role é usado SOMENTE para criar o usuário no Auth (GoTrue).
//  - As gravações no banco (profile, filiais, cliente) usam o JWT do admin que
//    chamou — o RLS já permite que um admin faça isso. Assim não dependemos do
//    service_role no PostgREST.
// A chave secreta nunca é exposta ao frontend; vem de env no servidor.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface Payload {
  email: string;
  password: string;
  full_name?: string | null;
  phone?: string | null;
  role?: 'admin' | 'secretaria' | 'cliente';
  branch_ids?: string[];
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
  const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const ANON = Deno.env.get('SUPABASE_ANON_KEY') ?? '';

  const authHeader = req.headers.get('Authorization') ?? '';
  const token = authHeader.replace('Bearer ', '');

  // Cliente do chamador (JWT do admin): checa papel E grava no banco (RLS aplica).
  const caller = createClient(SUPABASE_URL, ANON, { global: { headers: { Authorization: authHeader } } });
  const { data: userData, error: userErr } = await caller.auth.getUser(token);
  if (userErr || !userData.user) return json({ error: 'Não autenticado.' }, 401);

  const { data: me } = await caller.from('profiles').select('role').eq('id', userData.user.id).maybeSingle();
  if (!me || me.role !== 'admin') return json({ error: 'Apenas administradores podem criar usuários.' }, 403);

  let body: Payload;
  try { body = await req.json(); } catch { return json({ error: 'JSON inválido.' }, 400); }
  const email = (body.email ?? '').trim().toLowerCase();
  const password = body.password ?? '';
  const role = body.role ?? 'secretaria';
  const fullName = body.full_name ?? null;
  const phone = body.phone ?? null;
  if (!email || password.length < 6) return json({ error: 'Informe e-mail e senha (mínimo 6 caracteres).' }, 400);
  if (!['admin', 'secretaria', 'cliente'].includes(role)) return json({ error: 'Papel inválido.' }, 400);

  // service_role: cria o usuário no Auth, já confirmado (sem depender de e-mail).
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE, { auth: { persistSession: false } });
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: fullName, phone },
  });
  if (createErr || !created.user) return json({ error: createErr?.message ?? 'Falha ao criar usuário.' }, 400);
  const newId = created.user.id;

  // Gravações no banco com o JWT do admin (RLS permite admin).
  const { error: profErr } = await caller.from('profiles').upsert({ id: newId, full_name: fullName, phone, role });
  if (profErr) return json({ error: 'Usuário criado, mas falhou ao definir o perfil: ' + profErr.message, user_id: newId }, 207);

  const branchIds = Array.isArray(body.branch_ids) ? body.branch_ids : [];
  if (branchIds.length && role !== 'cliente') {
    const rows = branchIds.map((branch_id) => ({ profile_id: newId, branch_id }));
    const { error: sbErr } = await caller.from('staff_branches').upsert(rows, { onConflict: 'profile_id,branch_id' });
    if (sbErr) return json({ error: 'Perfil criado, mas falhou ao vincular filiais: ' + sbErr.message, user_id: newId }, 207);
  }
  if (role === 'cliente') {
    await caller.from('clients').upsert({ profile_id: newId, full_name: fullName ?? 'Cliente', phone }, { onConflict: 'profile_id' });
  }

  return json({ user_id: newId });
});
