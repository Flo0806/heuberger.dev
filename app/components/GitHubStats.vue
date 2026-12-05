<script setup lang="ts">
const { t } = useI18n();
const { data: stats } = await useGithubStats();
const { data: npmStats } = useNpmStats();
const { socials } = useAppConfig().site;

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

// Each figure links to where it can be checked - a number without a source is just a claim.
const figures = computed(() =>
  [
    { key: 'stars', value: stats.value.totalStars, href: socials.github },
    {
      key: 'nuxtPrs',
      value: stats.value.mergedNuxtPrs,
      // The search page, not /pulls: that is a signed-in dashboard and sends visitors to a login.
      href: 'https://github.com/search?q=is%3Apr+is%3Amerged+author%3AFlo0806+org%3Anuxt&type=pullrequests',
    },
    { key: 'downloads', value: npmStats.value.totalDownloads, href: socials.npm },
  ].filter((figure) => figure.value > 0),
);

const getRepoKey = (name: string) => name.replace(/\./g, '-');
</script>

<template>
  <div v-if="stats" class="glass rounded-2xl p-6 max-w-4xl mx-auto">
    <span class="block text-center text-zinc-500 dark:text-zinc-400 text-sm mb-3">{{
      t('github.title')
    }}</span>
    <div class="flex flex-wrap justify-center gap-x-10 gap-y-3 mb-5">
      <a
        v-for="figure in figures"
        :key="figure.key"
        :href="figure.href"
        target="_blank"
        rel="noopener noreferrer"
        class="text-center group"
      >
        <div class="text-2xl font-bold group-hover:text-orange-400 transition-colors">
          {{ compact.format(figure.value) }}
        </div>
        <div class="text-xs text-zinc-500 dark:text-zinc-400">{{ t(`github.${figure.key}`) }}</div>
      </a>
    </div>

    <!-- Repo Badges -->
    <div class="flex flex-wrap justify-center gap-3">
      <UTooltip
        v-for="repo in stats.repos"
        :key="repo.name"
        :text="t(`github.repos.${getRepoKey(repo.name)}`)"
      >
        <a
          :href="repo.url"
          target="_blank"
          rel="noopener noreferrer"
          class="glass px-4 py-2 rounded-xl flex items-center gap-2 hover:border-orange-500/50 hover:scale-105 transition-all cursor-pointer group"
        >
          <UIcon
            name="i-simple-icons-github"
            class="w-4 h-4 text-zinc-400 group-hover:text-orange-400 transition-colors"
          />
          <span
            class="text-sm font-medium text-zinc-300 group-hover:text-white transition-colors"
            >{{ repo.name }}</span
          >
          <span class="text-sm text-zinc-300 font-bold">{{ repo.stars }}</span>
          <UIcon name="i-heroicons-star-solid" class="w-3.5 h-3.5 text-yellow-500" />
        </a>
      </UTooltip>
    </div>
  </div>
</template>
