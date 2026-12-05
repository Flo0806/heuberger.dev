/**
 * Every head tag that search engines and social crawlers read.
 *
 * Called once from app.vue so the tags exist on every route, and driven by
 * i18n so title, description and og:locale follow the active language.
 *
 * On `meta keywords`: Google has ignored it for well over a decade. It is
 * emitted for the few engines that still look, but the real weight sits in the
 * title, the description and the JSON-LD `knowsAbout` list below - those are
 * what actually carry the ZUGFeRD/XRechnung, jasy, Nuxtathon and Nuxt topics.
 */
export function useSiteSeo() {
  const { t, locale, locales } = useI18n();
  const localeHead = useLocaleHead();
  const appConfig = useAppConfig();
  const route = useRoute();

  const site = appConfig.site;

  const canonical = computed(() => new URL(route.path, site.url).href);
  const ogImage = computed(() => new URL(site.ogImage, site.url).href);

  /** 'de-DE' -> 'de_DE'; Open Graph wants an underscore, i18n stores a dash. */
  const toOgLocale = (language: string) => language.replace('-', '_');

  const configured = computed(() =>
    locales.value.filter((entry) => typeof entry === 'object' && Boolean(entry.language)),
  );

  const ogLocale = computed(() =>
    toOgLocale(configured.value.find((entry) => entry.code === locale.value)?.language ?? ''),
  );

  /**
   * Built here rather than taken from useLocaleHead().meta: that returns loose
   * `MetaAttrs` records, which unhead's stricter meta union rejects. Two tags
   * are not worth a cast, and this way the language list stays the only source.
   */
  const alternateOgLocales = computed(() =>
    configured.value
      .filter((entry) => entry.code !== locale.value)
      .map((entry) => ({
        property: 'og:locale:alternate',
        content: toOgLocale(entry.language!),
      })),
  );

  useHead(() => ({
    // Carries lang="de"/"en" onto <html>; without it the document has no
    // language at all, which costs both SEO and screen-reader pronunciation.
    htmlAttrs: localeHead.value.htmlAttrs,
    // localeHead.link stays out on purpose: with strategy 'no_prefix' both
    // languages share one URL, so i18n emits no alternates anyway. Switching
    // to a prefix strategy means spreading it in here as well.
    link: [{ rel: 'canonical', href: canonical.value }],
    meta: [
      ...alternateOgLocales.value,
      // Not part of useSeoMeta's vocabulary, so it goes in by hand.
      { name: 'keywords', content: t('seo.keywords') },
    ],
  }));

  useSeoMeta({
    title: () => t('seo.title'),
    description: () => t('seo.description'),
    author: site.name,

    ogType: 'website',
    ogSiteName: site.name,
    ogTitle: () => t('seo.title'),
    ogDescription: () => t('seo.description'),
    ogUrl: () => canonical.value,
    ogImage: () => ogImage.value,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogImageType: 'image/jpeg',
    ogImageAlt: () => t('seo.imageAlt'),
    ogLocale: () => ogLocale.value,

    twitterCard: 'summary_large_image',
    twitterTitle: () => t('seo.title'),
    twitterDescription: () => t('seo.description'),
    twitterImage: () => ogImage.value,
    twitterImageAlt: () => t('seo.imageAlt'),
  });

  // One linked graph instead of a lone Person: the stable @ids let crawlers
  // and LLMs tie the person to FH SoftDev and Ährwerk as entities, and let
  // /cv extend the same Person instead of describing a second one.
  // `knowsAbout` is the machine-readable topic list, unlike the keywords tag.
  const ids = schemaIds(site.url);
  const { company, product } = site;

  useHead(() => ({
    script: [
      {
        key: 'site-jsonld',
        type: 'application/ld+json',
        innerHTML: JSON.stringify({
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebSite',
              '@id': ids.website,
              url: site.url,
              name: site.name,
              inLanguage: ['de', 'en'],
              publisher: { '@id': ids.person },
            },
            {
              '@type': 'Organization',
              '@id': ids.company,
              name: company.name,
              legalName: company.legalName,
              url: company.url,
              foundingDate: company.foundingDate,
              founder: { '@id': ids.person },
              address: {
                '@type': 'PostalAddress',
                addressLocality: company.locality,
                addressRegion: 'Bayern',
                addressCountry: 'DE',
              },
            },
            {
              '@type': 'SoftwareApplication',
              '@id': ids.product,
              name: product.name,
              url: product.url,
              description: t('company.product.schema'),
              applicationCategory: 'BusinessApplication',
              operatingSystem: 'Web',
              inLanguage: 'de',
              creator: { '@id': ids.person },
              publisher: { '@id': ids.company },
            },
            personNode(),
          ],
        }),
      },
    ],
  }));

  function personNode() {
    return {
      '@type': 'Person',
      '@id': ids.person,
      name: site.name,
      url: site.url,
      image: new URL('/img/profile.jpeg', site.url).href,
      jobTitle: t('hero.title'),
      description: t('seo.description'),
      sameAs: Object.values(site.socials),
      worksFor: { '@id': ids.company },
      knowsAbout: [
        'Nuxt',
        'Vue.js',
        'TypeScript',
        'Node.js',
        'ZUGFeRD',
        'XRechnung',
        'Factur-X',
        'EN 16931',
        'E-Rechnung',
        'PDF generation',
        'jasy',
        'Nuxtathon',
        'Nuxt Modules',
        'Fullstack Development',
        'Bakery software',
        'Bakery production planning',
      ],
    };
  }
}

/** Stable JSON-LD node ids, shared with /cv so both pages describe one graph. */
export function schemaIds(siteUrl: string) {
  return {
    website: `${siteUrl}/#website`,
    person: `${siteUrl}/#person`,
    company: `${siteUrl}/#fh-softdev`,
    product: `${siteUrl}/#aehrwerk`,
  };
}
