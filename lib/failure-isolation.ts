/**
 * Failure-isolation helpers for server components.
 *
 * Wraps independent data-fetching operations in `Promise.allSettled` so that
 * a failure in one section (e.g. breaking news) does not prevent other
 * sections (hero, latest, categories) from rendering.
 *
 * Usage:
 *   const results = await allSettledWithFallback({
 *     hero:      () => getHeroArticle(),
 *     latest:    () => getLatestArticles(),
 *     breaking:  () => getBreakingArticles(),
 *   }, { fallback: { hero: null, latest: [], breaking: [] } });
 *
 *   // results.hero.value  — or results.hero.reason on failure
 */

type Settled<T> =
  | { status: "fulfilled"; value: T }
  | { status: "rejected"; reason: unknown };

export type SettledMap<T extends Record<string, unknown>> = {
  [K in keyof T]: Settled<T[K]>;
};

export async function allSettledWithFallback<
  T extends Record<string, () => Promise<unknown>>,
>(
  operations: T,
  options: {
    fallback: {
      [K in keyof T]: Awaited<ReturnType<T[K]>>;
    };
  },
): Promise<{ [K in keyof T]: Awaited<ReturnType<T[K]>> }> {
  const entries = Object.entries(operations) as [
    keyof T,
    () => Promise<unknown>,
  ][];
  const settled = await Promise.allSettled(entries.map(([, fn]) => fn()));
  const result = {} as Record<keyof T, unknown>;

  entries.forEach(([key], index) => {
    const outcome = settled[index];

    if (outcome?.status === "fulfilled") {
      result[key] = outcome.value;
    } else {
      result[key] = options.fallback[key];
    }
  });

  return result as { [K in keyof T]: Awaited<ReturnType<T[K]>> };
}

export async function allSettledSilent<
  T extends Record<string, () => Promise<unknown>>,
>(
  operations: T,
): Promise<{ [K in keyof T]: Awaited<ReturnType<T[K]>> }> {
  const entries = Object.entries(operations) as [
    string,
    () => Promise<unknown>,
  ][];
  const settled = await Promise.allSettled(entries.map(([, fn]) => fn()));
  const result: Record<string, unknown> = {};

  entries.forEach(([key], index) => {
    const outcome = settled[index];
    if (outcome?.status === "fulfilled") {
      result[key] = outcome.value;
    }
  });

  return result as { [K in keyof T]: Awaited<ReturnType<T[K]>> };
}
