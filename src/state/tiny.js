// The smallest shared state: one value, and a way to hear about changes.
export function tiny(value) {
  const watchers = new Set();
  return {
    get: () => value,
    set(next) {
      value = next;
      for (const f of watchers) f();
    },
    subscribe(f) {
      watchers.add(f);
      return () => watchers.delete(f);
    },
  };
}
