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

const REQUEST = { headers: { 'User-Agent': 'heuberger.dev' }, timeout: 5000 };

/**
 * On a cold cache the homepage SSR, /cv.md and /llms.txt wait for this
 * handler, so the whole run gets a hard ceiling. Past it the run fails like
 * any other error: the cache keeps its last complete entry and callers
 * render without the figures.
 */
const BUDGET_MS = 20_000;

function withinBudget<T>(work: Promise<T>) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('npm stats exceeded their time budget')), BUDGET_MS);
  });
  return Promise.race([work, deadline]).finally(() => clearTimeout(timer));
}

/**
 * One request per package: the bulk endpoint does not accept scoped names
 * (@jasy/pdf, ...), which are most of the list.
 */
function lastMonthDownloads(name: string) {
  return $fetch<NpmDownloadsPoint>(`https://api.npmjs.org/downloads/point/last-month/${name}`, {
    ...REQUEST,
    retry: 2,
    retryDelay: 1000,
  }).then((point) => point.downloads);
}

/**
 * npm answers 429 to a burst of ~27 parallel requests, so they go in small
 * batches. Any package still failing fails the whole run on purpose: the
 * cache then keeps serving the last complete result instead of caching a sum
 * with holes in it for six hours.
 */
async function downloadsByPackage(packages: string[]) {
  const BATCH = 4;
  const counts: number[] = [];
  for (let i = 0; i < packages.length; i += BATCH) {
    counts.push(...(await Promise.all(packages.slice(i, i + BATCH).map(lastMonthDownloads))));
  }
  return counts;
}

async function collect() {
  // A failed search throws on purpose, like a failed download lookup: an empty
  // answer here would replace the last complete entry for six hours.
  const result = await $fetch<NpmSearchResponse>('https://registry.npmjs.org/-/v1/search', {
    ...REQUEST,
    query: { text: `maintainer:${MAINTAINER}`, size: PAGE_SIZE },
  });

  const packages = result.objects.map((entry) => entry.package.name).sort();
  const counts = await downloadsByPackage(packages);
  const downloads = Object.fromEntries(packages.map((name, i) => [name, counts[i]!]));
  const totalDownloads = counts.reduce((sum, count) => sum + count, 0);

  return { count: packages.length, packages, downloads, totalDownloads };
}

export default defineCachedEventHandler(() => withinBudget(collect()), {
  // Publishing is not a per-minute event, so this is cached hard.
  maxAge: 60 * 60 * 6,
  // A whole day of stale-while-revalidate: yesterday's number beats none.
  staleMaxAge: 60 * 60 * 24,
  name: 'npm-stats-downloads',
});
