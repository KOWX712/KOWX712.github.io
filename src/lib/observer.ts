type ObserverCallback = () => void;

type ObserverBucket = {
  observer: IntersectionObserver;
  callbacks: Map<Element, ObserverCallback>;
};

const buckets = new Map<string, ObserverBucket>();

function getBucket(threshold: number, rootMargin: string): ObserverBucket {
  const key = `${threshold}|${rootMargin}`;
  let bucket = buckets.get(key);
  if (bucket) return bucket;

  const callbacks = new Map<Element, ObserverCallback>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const cb = callbacks.get(entry.target);
        if (!cb) continue;
        callbacks.delete(entry.target);
        observer.unobserve(entry.target);
        cb();
      }
    },
    { threshold, rootMargin },
  );

  bucket = { observer, callbacks };
  buckets.set(key, bucket);
  return bucket;
}

/**
 * Observe an element once using a shared IntersectionObserver pool keyed by
 * (threshold, rootMargin). Automatically unobserves when triggered or cleaned up.
 */
export function observeOnce(
  element: Element,
  callback: ObserverCallback,
  options: { threshold?: number; rootMargin?: string } = {},
): () => void {
  if (typeof IntersectionObserver === "undefined") {
    callback();
    return () => {};
  }

  const threshold = options.threshold ?? 0.15;
  const rootMargin = options.rootMargin ?? "0px";
  const bucket = getBucket(threshold, rootMargin);

  bucket.callbacks.set(element, callback);
  bucket.observer.observe(element);

  return () => {
    bucket.callbacks.delete(element);
    bucket.observer.unobserve(element);
  };
}
