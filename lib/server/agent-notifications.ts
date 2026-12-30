import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Avisos que corresponden a un gestor: los de las operaciones que registró y
 * los dirigidos a él sin operación (p. ej. una solicitud de recarga).
 *
 * `!inner` es imprescindible. Sin él, filtrar por `transfer.agent_id` sólo vacía
 * la relación y devuelve los avisos de todos los usuarios, que incluyen códigos
 * de envío y de retiro en efectivo.
 */
const OWN_TRANSFER = 'transfer:transfers!notifications_transfer_id_fkey!inner';

const TRANSFER_COLUMNS =
  'transfer_code, sender_name, receiver_name, receiver_phone, amount, currency, destination_city, created_at, agent_id';

type Row = { id: string; created_at: string } & Record<string, unknown>;

export async function listAgentNotifications(client: SupabaseClient, agentId: string, limit: number): Promise<Row[]> {
  const [transfers, direct] = await Promise.all([
    client
      .from('notifications')
      .select(`*, ${OWN_TRANSFER}(${TRANSFER_COLUMNS})`)
      .eq('transfer.agent_id', agentId)
      .order('created_at', { ascending: false })
      .limit(limit),
    client
      .from('notifications')
      .select('*')
      .eq('user_id', agentId)
      .is('transfer_id', null)
      .order('created_at', { ascending: false })
      .limit(limit),
  ]);
  if (transfers.error) throw transfers.error;
  if (direct.error) throw direct.error;

  return [...((transfers.data ?? []) as unknown as Row[]), ...((direct.data ?? []) as Row[])]
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .slice(0, limit);
}

export async function countUnreadAgentNotifications(client: SupabaseClient, agentId: string): Promise<number> {
  const [transfers, direct] = await Promise.all([
    client
      .from('notifications')
      .select(`id, ${OWN_TRANSFER}(agent_id)`, { count: 'exact', head: true })
      .eq('transfer.agent_id', agentId)
      .eq('is_read', false),
    client
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', agentId)
      .is('transfer_id', null)
      .eq('is_read', false),
  ]);
  if (transfers.error) throw transfers.error;
  if (direct.error) throw direct.error;
  return (transfers.count ?? 0) + (direct.count ?? 0);
}

export async function unreadAgentNotificationIds(client: SupabaseClient, agentId: string): Promise<string[]> {
  const [transfers, direct] = await Promise.all([
    client
      .from('notifications')
      .select(`id, ${OWN_TRANSFER}(agent_id)`)
      .eq('transfer.agent_id', agentId)
      .eq('is_read', false),
    client
      .from('notifications')
      .select('id')
      .eq('user_id', agentId)
      .is('transfer_id', null)
      .eq('is_read', false),
  ]);
  if (transfers.error) throw transfers.error;
  if (direct.error) throw direct.error;
  return [...((transfers.data ?? []) as unknown as { id: string }[]), ...(direct.data ?? [])].map((n) => String(n.id));
}

/** Mismo criterio para un aviso concreto, antes de marcarlo o borrarlo. */
export async function agentNotificationAccess(
  client: SupabaseClient,
  agentId: string,
  id: string,
): Promise<'ok' | 'missing' | 'forbidden'> {
  const { data: notification, error } = await client
    .from('notifications')
    .select('transfer_id, user_id')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!notification) return 'missing';
  if (!notification.transfer_id) return notification.user_id === agentId ? 'ok' : 'forbidden';

  const { data: transfer, error: transferError } = await client
    .from('transfers')
    .select('agent_id')
    .eq('id', notification.transfer_id)
    .maybeSingle();
  if (transferError) throw transferError;
  return transfer?.agent_id === agentId ? 'ok' : 'forbidden';
}
