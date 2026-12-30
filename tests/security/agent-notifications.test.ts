import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createClient } from '@supabase/supabase-js';
import {
  agentNotificationAccess,
  countUnreadAgentNotifications,
  listAgentNotifications,
  unreadAgentNotificationIds,
} from '../../lib/server/agent-notifications.ts';

/** Cliente real de Supabase con la red sustituida: se comprueba la petición que sale. */
function fake(reply: (url: URL) => unknown, count = 0) {
  const urls: URL[] = [];
  const client = createClient('http://supabase.test', 'clave-de-prueba', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (input, init) => {
        const url = new URL(String(input));
        urls.push(url);
        return new Response(init?.method === 'HEAD' ? null : JSON.stringify(reply(url)), {
          status: 200,
          headers: { 'content-type': 'application/json', 'content-range': `*/${count}` },
        });
      },
    },
  });
  return { client, urls };
}

const byTransfer = (url: URL) => url.searchParams.has('transfer.agent_id');

/** Toda consulta debe quedar limitada al gestor en la fila, no sólo en la relación. */
function assertScoped(urls: URL[]) {
  assert.equal(urls.length, 2);
  for (const url of urls) {
    const q = url.searchParams;
    if (byTransfer(url)) {
      assert.match(q.get('select') ?? '', /transfers!notifications_transfer_id_fkey!inner\(/);
      assert.equal(q.get('transfer.agent_id'), 'eq.gestor');
    } else {
      assert.equal(q.get('user_id'), 'eq.gestor');
      assert.equal(q.get('transfer_id'), 'is.null');
    }
  }
}

test('La lista de un gestor une sus operaciones y sus avisos directos, por fecha', async () => {
  const { client, urls } = fake((url) =>
    byTransfer(url)
      ? [{ id: 'envio', created_at: '2026-12-01T10:00:00Z' }]
      : [{ id: 'recarga', created_at: '2026-12-02T10:00:00Z' }],
  );
  const list = await listAgentNotifications(client, 'gestor', 50);
  assert.deepEqual(list.map((n) => n.id), ['recarga', 'envio']);
  assert.equal((await listAgentNotifications(client, 'gestor', 1)).length, 1);
  assertScoped(urls.slice(0, 2));
});

test('El contador y «marcar todas» usan el mismo límite', async () => {
  const counted = fake(() => [], 3);
  assert.equal(await countUnreadAgentNotifications(counted.client, 'gestor'), 6);
  assertScoped(counted.urls);

  const marked = fake((url) => [{ id: byTransfer(url) ? 'envio' : 'recarga' }]);
  assert.deepEqual(await unreadAgentNotificationIds(marked.client, 'gestor'), ['envio', 'recarga']);
  assertScoped(marked.urls);
  for (const url of [...counted.urls, ...marked.urls]) assert.equal(url.searchParams.get('is_read'), 'eq.false');
});

test('Un aviso ajeno no se puede marcar ni borrar', async () => {
  const access = (notification: object | null, agent = 'otro') => {
    const { client } = fake((url) =>
      url.pathname.endsWith('/transfers') ? [{ agent_id: agent }] : notification ? [notification] : [],
    );
    return agentNotificationAccess(client, 'gestor', 'aviso');
  };
  assert.equal(await access(null), 'missing');
  assert.equal(await access({ transfer_id: 't', user_id: null }), 'forbidden');
  assert.equal(await access({ transfer_id: 't', user_id: null }, 'gestor'), 'ok');
  // Código de retiro de un cliente: lleva user_id pero no operación.
  assert.equal(await access({ transfer_id: null, user_id: 'cliente' }), 'forbidden');
  assert.equal(await access({ transfer_id: null, user_id: null }), 'forbidden');
  assert.equal(await access({ transfer_id: null, user_id: 'gestor' }), 'ok');
});

test('Las rutas no filtran por la relación por su cuenta', async () => {
  for (const route of ['', 'read/', 'read-all/', 'unread-count/']) {
    const source = await readFile(new URL(`../../app/api/me/notifications/${route}route.ts`, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /transfer\.agent_id/);
    assert.match(source, /agent-notifications/);
  }
});
