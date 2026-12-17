/**
 * Tiny change feed: after a service writes something it emits a topic,
 * and every hook listening to that topic refetches. This keeps all screens
 * in sync with your own changes. (Changes by other users show up when you
 * open the screen again or pull down to refresh.)
 */
export type Topic = 'items' | 'requests';
type Listener = (topic: Topic) => void;

const listeners = new Set<Listener>();

export function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emit(topic: Topic) {
  listeners.forEach((l) => l(topic));
}
