interface GitHubRepo {
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  language: string | null;
}

// Configure which repos to show (owner/repo format)
const FEATURED_REPOS = [
  'jano-editor/jano',
  'Flo0806/dm-hero',
  'Flo0806/nuxt-freeform',
  'Flo0806/vorm',
  'Flo0806/nuxt.care',
  'jasy-pdf/jasy',
  'Flo0806/nuxtathon',
  'Flo0806/nuxt-spyglass',
  'Flo0806/nuxt-pigeon',
];

/** The hero awaits this during SSR; a hanging GitHub call must not hold the page. */
const TIMEOUT_MS = 5000;

/** Merged pull requests into the nuxt org - the proof behind "Nuxt contributor". */
const NUXT_PRS_QUERY = 'is:pr is:merged author:Flo0806 org:nuxt';

export default defineCachedEventHandler(
  async () => {
    const config = useRuntimeConfig();
    const headers = {
      Authorization: `Bearer ${config.githubToken}`,
      Accept: 'application/vnd.github.v3+json',
      'User-Agent': 'heuberger.dev',
    };

    const repoPromises = FEATURED_REPOS.map((repo) =>
      $fetch<GitHubRepo>(`https://api.github.com/repos/${repo}`, {
        headers,
        timeout: TIMEOUT_MS,
      }).catch(() => null),
    );

    // Only the count is needed, so one result per page keeps the response tiny.
    const nuxtPrsPromise = $fetch<{ total_count: number }>('https://api.github.com/search/issues', {
      headers,
      timeout: TIMEOUT_MS,
      query: { q: NUXT_PRS_QUERY, per_page: 1 },
    })
      .then((result) => result.total_count)
      .catch(() => 0);

    const repos = (await Promise.all(repoPromises)).filter(
      (repo): repo is GitHubRepo => repo !== null,
    );

    // Sort by stars
    repos.sort((a, b) => b.stargazers_count - a.stargazers_count);

    const totalStars = repos.reduce((sum, repo) => sum + repo.stargazers_count, 0);
    const mergedNuxtPrs = await nuxtPrsPromise;

    return {
      totalStars,
      mergedNuxtPrs,
      repos: repos.map((repo) => ({
        name: repo.name,
        fullName: repo.full_name,
        url: repo.html_url,
        description: repo.description,
        stars: repo.stargazers_count,
        language: repo.language,
      })),
    };
  },
  {
    maxAge: 60 * 5, // 5 minutes
    staleMaxAge: 60 * 60, // 1 hour stale-while-revalidate
    name: 'github-stats-prs',
  },
);
