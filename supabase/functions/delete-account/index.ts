// Edge Function: delete-account (PRD Section 5, M1, BR17)
// Called by the app with the user's own access token. Uses the service role (available to
// Edge Functions automatically) to delete Storage files and the auth user.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const url = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const authHeader = req.headers.get('Authorization') ?? '';

  // 1. Who is asking? (their own token)
  const asUser = createClient(url, anonKey, { global: { headers: { Authorization: authHeader } } });
  const { data: userData, error: userError } = await asUser.auth.getUser();
  if (userError || !userData.user) return json({ error: 'NOT_ALLOWED' }, 401);
  const userId = userData.user.id;

  // 2. Blocked while an Order is active or a Report is Open
  const { data: blocker, error: blockerError } = await asUser.rpc('delete_account_blocker');
  if (blockerError) return json({ error: 'UNKNOWN' }, 500);
  if (blocker) return json({ error: blocker }, 409);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

  // Runners are removed by Admin, not from the app
  const { data: profile } = await admin.from('profiles').select('role').eq('id', userId).maybeSingle();
  if (profile?.role === 'runner') return json({ error: 'NOT_ALLOWED' }, 403);

  // 3. Delete the customer's photos from Storage
  const { data: orders } = await admin.from('orders').select('id').eq('customer_id', userId);
  const orderIds = (orders ?? []).map((o) => o.id);
  if (orderIds.length > 0) {
    const { data: photos } = await admin
      .from('pair_photos')
      .select('storage_path, pairs!inner(order_id)')
      .in('pairs.order_id', orderIds);
    const paths = (photos ?? []).map((p) => p.storage_path as string);
    for (let i = 0; i < paths.length; i += 100) {
      const { error } = await admin.storage.from('pair-photos').remove(paths.slice(i, i + 100));
      if (error) return json({ error: 'UNKNOWN' }, 500);
    }
  }

  // 4. Anonymise Orders, delete reports/ratings/notifications/photo rows (BR17)
  const { error: anonError } = await admin.rpc('anonymise_customer', { p_user: userId });
  if (anonError) return json({ error: 'UNKNOWN' }, 500);

  // 5. Delete the login account (profile row is removed by ON DELETE CASCADE)
  const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
  if (deleteError) return json({ error: 'UNKNOWN' }, 500);

  return json({ ok: true });
});
