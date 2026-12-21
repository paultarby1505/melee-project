// Mêlée — gestion des comptes (Supabase Auth).
//
// Les opérations qui demandent la clé de service passent ici, jamais
// par le navigateur :
// - migrate        : première connexion d'un compte créé avec l'ancienne
//                    connexion (vérifie l'ancien mot de passe et crée le
//                    compte Supabase Auth correspondant) ;
// - bootstrap      : création du tout premier compte admin ;
// - create-user    : création d'un compte (admin uniquement) ;
// - reset-password : nouveau mot de passe (admin uniquement) ;
// - delete-user    : suppression d'un compte (admin uniquement).
//
// Déployée avec verify_jwt = false : la clé publique « sb_publishable »
// n'est pas un JWT. Les actions admin vérifient elles-mêmes le jeton
// de l'utilisateur connecté.

import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MIN_PASSWORD = 8;
const ROLES = ['admin', 'membre', 'educateur'];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

async function sha256Hex(text: string) {
  const buf = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(text)
  );
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// Même calcul que dans l'application (src/App.jsx : authEmail).
export async function authEmail(username: string) {
  const h = await sha256Hex(`melee::${username.trim().toLowerCase()}`);
  return `u${h.slice(0, 40)}@melee-usb.invalid`;
}

// Ancien hash : sha256("<username en minuscules>::<mot de passe>").
function legacyHash(username: string, password: string) {
  return sha256Hex(`${username.toLowerCase()}::${password}`);
}

function cleanPermissions(input: unknown) {
  const out: Record<string, Record<string, boolean>> = {};
  if (!input || typeof input !== 'object') return out;
  for (const [section, acts] of Object.entries(
    input as Record<string, unknown>
  )) {
    if (!/^[a-z-]{2,40}$/.test(section) || !acts || typeof acts !== 'object')
      continue;
    const a = acts as Record<string, unknown>;
    out[section] = {
      view: a.view === true,
      create: a.create === true,
      edit: a.edit === true,
      delete: a.delete === true,
    };
  }
  return out;
}

async function findUser(username: string) {
  const { data, error } = await admin
    .from('users')
    .select('*')
    .ilike('username', username.replace(/[\\%_]/g, '\\$&'))
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function createAuthAccount(username: string, password: string) {
  const { data, error } = await admin.auth.admin.createUser({
    email: await authEmail(username),
    password,
    email_confirm: true,
    user_metadata: { melee_username: username },
  });
  if (error) throw error;
  return data.user.id;
}

async function requireAdmin(req: Request) {
  const token = (req.headers.get('Authorization') || '').replace(
    /^Bearer\s+/i,
    ''
  );
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  const { data: row } = await admin
    .from('users')
    .select('*')
    .eq('auth_id', data.user.id)
    .maybeSingle();
  return row && row.role === 'admin' ? row : null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'bad_request' }, 400);
  }

  const action = String(body.action || '');
  const username = String(body.username || '').trim();

  try {
    // -------------------------------------------------------------
    if (action === 'migrate') {
      const password = String(body.password || '');
      const newPassword = body.newPassword ? String(body.newPassword) : '';
      const row = username ? await findUser(username) : null;

      // Même réponse qu'un mauvais mot de passe : on ne révèle pas
      // quels identifiants existent.
      if (!row || row.auth_id || !row.password_hash)
        return json({ error: 'invalid' }, 401);

      if ((await legacyHash(row.username, password)) !== row.password_hash)
        return json({ error: 'invalid' }, 401);

      const finalPassword = newPassword || password;
      if (finalPassword.length < MIN_PASSWORD)
        return json({ error: 'weak_password', min: MIN_PASSWORD }, 400);

      const authId = await createAuthAccount(row.username, finalPassword);
      const { error } = await admin
        .from('users')
        .update({ auth_id: authId, password_hash: null })
        .eq('id', row.id);
      if (error) throw error;

      return json({ ok: true, username: row.username });
    }

    // -------------------------------------------------------------
    if (action === 'bootstrap') {
      const { count, error: cErr } = await admin
        .from('users')
        .select('id', { count: 'exact', head: true });
      if (cErr) throw cErr;
      if ((count ?? 0) > 0) return json({ error: 'forbidden' }, 403);

      const password = String(body.password || '');
      const displayName = String(body.displayName || '').trim() || username;
      if (!username) return json({ error: 'bad_request' }, 400);
      if (password.length < MIN_PASSWORD)
        return json({ error: 'weak_password', min: MIN_PASSWORD }, 400);

      const authId = await createAuthAccount(username, password);
      const { error } = await admin.from('users').insert({
        username,
        display_name: displayName,
        role: 'admin',
        auth_id: authId,
        password_hash: null,
      });
      if (error) {
        await admin.auth.admin.deleteUser(authId);
        throw error;
      }
      return json({ ok: true });
    }

    // -------------------------------------------------------------
    // Actions réservées aux admins
    const me = await requireAdmin(req);
    if (!me) return json({ error: 'forbidden' }, 403);

    if (action === 'create-user') {
      const password = String(body.password || '');
      const displayName = String(body.displayName || '').trim() || username;
      const role = String(body.role || 'membre');
      if (!username || !ROLES.includes(role))
        return json({ error: 'bad_request' }, 400);
      if (password.length < MIN_PASSWORD)
        return json({ error: 'weak_password', min: MIN_PASSWORD }, 400);
      if (await findUser(username)) return json({ error: 'exists' }, 409);

      const authId = await createAuthAccount(username, password);
      const { error } = await admin.from('users').insert({
        username,
        display_name: displayName,
        role,
        permissions: cleanPermissions(body.permissions),
        auth_id: authId,
        password_hash: null,
      });
      if (error) {
        await admin.auth.admin.deleteUser(authId);
        throw error;
      }
      return json({ ok: true });
    }

    if (action === 'reset-password') {
      const password = String(body.password || '');
      if (password.length < MIN_PASSWORD)
        return json({ error: 'weak_password', min: MIN_PASSWORD }, 400);
      const row = await findUser(username);
      if (!row) return json({ error: 'not_found' }, 404);

      if (row.auth_id) {
        const { error } = await admin.auth.admin.updateUserById(row.auth_id, {
          password,
        });
        if (error) throw error;
      } else {
        const authId = await createAuthAccount(row.username, password);
        const { error } = await admin
          .from('users')
          .update({ auth_id: authId, password_hash: null })
          .eq('id', row.id);
        if (error) throw error;
      }
      return json({ ok: true });
    }

    if (action === 'delete-user') {
      const row = await findUser(username);
      if (!row) return json({ error: 'not_found' }, 404);
      if (row.id === me.id) return json({ error: 'self' }, 400);

      const { error } = await admin.from('users').delete().eq('id', row.id);
      if (error) throw error;
      if (row.auth_id) await admin.auth.admin.deleteUser(row.auth_id);
      return json({ ok: true });
    }

    return json({ error: 'unknown_action' }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: 'server' }, 500);
  }
});
