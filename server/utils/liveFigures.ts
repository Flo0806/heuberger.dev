/**
 * The live proof figures for the machine-readable routes (llms.txt, cv.md).
 * Read through the same cached endpoints the page uses, so all outputs agree.
 */
export async function getLiveFigures() {
  // Either source can be down or rate-limited; a missing figure is left out by
  // the callers instead of failing the whole route.
  const [github, npm] = await Promise.all([
    $fetch<{ totalStars: number; mergedNuxtPrs: number }>('/api/github-stats').catch(() => ({
      totalStars: 0,
      mergedNuxtPrs: 0,
    })),
    $fetch<{ count: number; totalDownloads: number }>('/api/npm-stats').catch(() => ({
      count: 0,
      totalDownloads: 0,
    })),
  ]);

  return {
    mergedNuxtPrs: github.mergedNuxtPrs,
    totalStars: github.totalStars,
    packages: npm.count,
    monthlyDownloads: npm.totalDownloads,
  };
}

export type LiveFigures = Awaited<ReturnType<typeof getLiveFigures>>;
