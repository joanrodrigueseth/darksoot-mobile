import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { fetchContacts } from '../api/client';
import { getDelivery } from './delivery';
import { notifyNewMessages } from './messageNotify';

const POLL_MS = 7000;

/** Observa unread e dispara toast quando chega mensagem fora do chat aberto. */
export function MessageWatcher() {
  const seen = useRef<Map<string, number> | null>(null);

  useEffect(() => {
    let alive = true;

    const tick = async () => {
      if (AppState.currentState !== 'active') return;
      try {
        const { contacts } = await fetchContacts();
        if (!alive) return;
        if (!seen.current) {
          seen.current = new Map(contacts.map((c) => [c.id, c.unread]));
          return;
        }
        for (const c of contacts) {
          const prev = seen.current.get(c.id) ?? 0;
          const delivery = getDelivery(c.id);
          if (
            c.unlocked &&
            c.unread > prev &&
            !delivery?.running &&
            (delivery?.remainingNpc ?? 0) === 0
          ) {
            notifyNewMessages(c.id, c.unread - prev, {
              name: c.name,
              preview: c.lastMessage,
            });
          }
          seen.current.set(c.id, c.unread);
        }
      } catch {
        // offline / ainda sem sessão
      }
    };

    void tick();
    const id = setInterval(() => void tick(), POLL_MS);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void tick();
    });

    return () => {
      alive = false;
      clearInterval(id);
      sub.remove();
    };
  }, []);

  return null;
}
