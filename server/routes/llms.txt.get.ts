import { cvByLocale } from '#shared/cv';

/**
 * llms.txt - the entry point AI crawlers look for first (llmstxt.org format).
 * Says who this is, how the person relates to FH SoftDev and Ährwerk, and
 * points at the Markdown CV instead of leaving models to parse a hydrated page.
 * Projects come from the CV data, so this list cannot drift from /cv; the
 * figures come from the same cached endpoints the page shows.
 */
export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Content-Type', 'text/plain; charset=utf-8');
  setResponseHeader(event, 'Cache-Control', 'public, max-age=3600');

  const live = await getLiveFigures();
  const figures = [
    live.mergedNuxtPrs &&
      `- ${live.mergedNuxtPrs} merged pull requests in the Nuxt GitHub organization (nuxt/nuxt, nuxt/cli, nuxt/modules and more)`,
    live.monthlyDownloads &&
      `- ${live.monthlyDownloads.toLocaleString('en')} npm downloads in the last month across ${live.packages} published packages`,
    live.totalStars && `- ${live.totalStars} GitHub stars on his featured open source projects`,
  ]
    .filter(Boolean)
    .join('\n');

  const projects = cvByLocale.en.projects
    .map((project) => `- [${project.name}](${project.href}): ${project.description}`)
    .join('\n');

  return `# Florian Heuberger

> Senior Fullstack Developer (Vue, Nuxt, TypeScript, Node.js) from the Upper Palatinate, Bavaria. Nuxt ecosystem member, Nuxtathon #1 champion 2026, founder and owner of the software company FH SoftDev and creator of Ährwerk, bakery software built by a master baker.

Florian is a master baker who moved into software development: coding since 2000, 17 years in leadership roles, full-time developer since 2022. He works as Senior Fullstack Developer and team lead at DADG, has run FH SoftDev since 2016 and maintains several open source packages around Nuxt, Vue and e-invoicing (ZUGFeRD, XRechnung).

## In numbers (live)

${figures}

## Résumé

- [CV, German](https://heuberger.dev/cv.md): Lebenslauf als Markdown
- [CV, English](https://heuberger.dev/cv.md?lang=en): Résumé as Markdown
- [CV, web](https://heuberger.dev/cv): Human-readable version with JSON-LD Person schema

## Company and product

- [FH SoftDev](https://fh-softdev.de): Florian's software company (sole proprietorship, Freihung, Bavaria, since 2016). Custom software, IT consulting, operations and maintenance. Builds LSE, the production software running at Globus Meisterbäckerei for more than ten years.
- [Ährwerk](https://aehrwerk.de): Bakery software by FH SoftDev, designed from Florian's years as a master baker. Orders, standing orders, recipes, baking lists, packing lists, delivery notes, shift planning and e-invoices (XRechnung, ZUGFeRD) in one web app.

## Open source and projects

${projects}

## Profiles

- [GitHub](https://github.com/Flo0806)
- [npm](https://www.npmjs.com/~flogersoft)
- [LinkedIn](https://www.linkedin.com/in/flo-heuberger/)
- [Bluesky](https://bsky.app/profile/flo-heuberger.bsky.social)
`;
});
