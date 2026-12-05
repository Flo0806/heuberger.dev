/**
 * npm packages published under this maintainer and their downloads over the
 * last month - per package for the project cards, summed for the site-wide
 * "in use" figure. Fetched server-side so the numbers are in the SSR HTML that
 * crawlers and LLMs read, not filled in later by the browser.
 *
 * A single `maintainer:` search covers the personal packages *and* every org
 * scope (@jasy, @jano-editor, @flumen-dev, ...) in one request, so no list of
 * scopes has to be kept in sync here — publishing under a new org is picked
 * up automatically.
 */
const MAINTAINER = 'flogersoft';

/** The registry search API caps one page at 250, far above the current count. */
const PAGE_SIZE = 250;

interface NpmSearchResponse {
  total: number;
  objects: { package: { name: string } }[];
}

interface NpmDownloadsPoint {
  downloads: number;
}

/**
 * On a cold cache the homepage SSR, /cv.md and /llms.txt wait for this
 * handler, so the whole run gets a hard ceiling. When it is spent, requests in
 * flight are aborted and no new ones start; the run fails like any other
 * error, the cache keeps its last complete entry and callers render without
 * the figures.
 */
const BUDGET_MS = 20_000;
const REQUEST_TIMEOUT_MS = 5000;
const ATTEMPTS = 3;
const RETRY_DELAY_MS = 1000;

/** Statuses worth another attempt; any other HTTP answer is final. */
const TRANSIENT = new Set([408, 425, 429, 500, 502, 503, 504]);

/** The HTTP status of a failed fetch, or undefined for network errors and timeouts. */
const statusOf = (error: unknown) => (error as { status?: number } | null)?.status;

/**
 * One npm call with its own timeout per attempt. Retried here rather than by
 * ofetch: ofetch drops `timeout` once a `signal` is passed, and its retries
 * would reuse a signal that has already fired.
 */
async function npmGet<T>(url: string, budget: AbortSignal, query?: Record<string, unknown>) {
  for (let attempt = 1; ; attempt++) {
    budget.throwIfAborted();
    try {
      return await $fetch<T>(url, {
        query,
        headers: { 'User-Agent': 'heuberger.dev' },
        retry: false,
        signal: AbortSignal.any([budget, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
      });
    } catch (error) {
      const status = statusOf(error);
      const transient = status === undefined || TRANSIENT.has(status);
      if (!transient || attempt >= ATTEMPTS || budget.aborted) throw error;
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
}

/**
 * One request per package: the bulk endpoint does not accept scoped names
 * (@jasy/pdf, ...), which are most of the list. A 404 is a definite answer
 * (unpublished, search index not caught up yet) and counts as 0; failing the
 * run on it would block the figure until the index drops the package.
 */
function lastMonthDownloads(name: string, budget: AbortSignal) {
  return npmGet<NpmDownloadsPoint>(
    `https://api.npmjs.org/downloads/point/last-month/${name}`,
    budget,
  )
    .then((point) => point.downloads)
    .catch((error) => {
      if (statusOf(error) === 404) return 0;
      throw error;
    });
}

/**
 * npm answers 429 to a burst of ~27 parallel requests, so they go in small
 * batches. Any package still failing fails the whole run on purpose: the
 * cache then keeps serving the last complete result instead of caching a sum
 * with holes in it for six hours.
 */
async function downloadsByPackage(packages: string[], budget: AbortSignal) {
  const BATCH = 4;
  const counts: number[] = [];
  for (let i = 0; i < packages.length; i += BATCH) {
    budget.throwIfAborted();
    const batch = packages.slice(i, i + BATCH);
    counts.push(...(await Promise.all(batch.map((name) => lastMonthDownloads(name, budget)))));
  }
  return counts;
}

async function collect(budget: AbortSignal) {
  // A failed search throws on purpose, like a failed download lookup: an empty
  // answer here would replace the last complete entry for six hours.
  const result = await npmGet<NpmSearchResponse>('https://registry.npmjs.org/-/v1/search', budget, {
    text: `maintainer:${MAINTAINER}`,
    size: PAGE_SIZE,
  });

  const packages = result.objects.map((entry) => entry.package.name).sort();
  const counts = await downloadsByPackage(packages, budget);
  const downloads = Object.fromEntries(packages.map((name, i) => [name, counts[i]!]));
  const totalDownloads = counts.reduce((sum, count) => sum + count, 0);

  return { count: packages.length, packages, downloads, totalDownloads };
}

export default defineCachedEventHandler(() => collect(AbortSignal.timeout(BUDGET_MS)), {
  // Publishing is not a per-minute event, so this is cached hard.
  maxAge: 60 * 60 * 6,
  // A whole day of stale-while-revalidate: yesterday's number beats none.
  staleMaxAge: 60 * 60 * 24,
  name: 'npm-stats-downloads',
});
