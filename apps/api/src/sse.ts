type Listener = (event: { type: string; data: unknown }) => void;

const channels = new Map<string, Set<Listener>>();

export function subscribe(escrowId: string, listener: Listener): () => void {
  let set = channels.get(escrowId);
  if (!set) {
    set = new Set();
    channels.set(escrowId, set);
  }
  set.add(listener);
  return () => {
    set?.delete(listener);
    if (set && set.size === 0) channels.delete(escrowId);
  };
}

export function publish(escrowId: string, type: string, data: unknown): void {
  const set = channels.get(escrowId);
  if (!set) return;
  for (const listener of set) {
    try {
      listener({ type, data });
    } catch {
      // a broken listener must not block the others
    }
  }
}
