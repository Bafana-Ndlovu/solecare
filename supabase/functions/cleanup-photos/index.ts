// Edge Function: cleanup-photos (BR15). Called daily by pg_cron with the service role key.
import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  if (req.headers.get('Authorization') !== `Bearer ${serviceKey}`) {
    return new Response('Forbidden', { status: 403 });
  }
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey, { auth: { persistSession: false } });

  const { data, error } = await admin.rpc('photos_due_for_deletion');
  if (error) return new Response(error.message, { status: 500 });
  const rows = (data ?? []) as { photo_id: string; storage_path: string; order_id: string }[];

  for (let i = 0; i < rows.length; i += 100) {
    const batch = rows.slice(i, i + 100);
    const { error: removeError } = await admin.storage.from('pair-photos').remove(batch.map((r) => r.storage_path));
    if (removeError) return new Response(removeError.message, { status: 500 });
    await admin.from('pair_photos').delete().in('id', batch.map((r) => r.photo_id));
  }

  const orderIds = [...new Set(rows.map((r) => r.order_id))];
  if (orderIds.length > 0) {
    await admin.from('orders').update({ photos_deleted_at: new Date().toISOString() }).in('id', orderIds);
  }

  return new Response(JSON.stringify({ deleted: rows.length }), { headers: { 'Content-Type': 'application/json' } });
});
