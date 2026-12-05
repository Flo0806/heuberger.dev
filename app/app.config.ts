export default defineAppConfig({
  ui: {
    icons: {
      // UColorModeButton shows `dark` while in dark mode and `light` while in
      // light mode - i.e. the state you are already in. Swapped so the icon
      // shows the state you switch TO, which is what its own aria-label
      // ("switch to light") has been saying all along.
      dark: 'i-lucide:sun',
      light: 'i-lucide:moon',
    },
    colors: {
      // Glacier traegt alles Interaktive - Buttons, Links, Focus-Ringe.
      primary: 'glacier',
      // Ember ist Signal, kein Grundton. Nur ueber color="accent" abrufbar.
      accent: 'orange',
      secondary: 'glacier',
      neutral: 'ink',
      info: 'glacier',
      // Semantik bewusst weg vom Orange-Bereich, damit sie nicht mit Ember konkurriert.
      success: 'emerald',
      warning: 'yellow',
      error: 'rose',
    },
  },
  // Site metadata
  site: {
    name: 'Florian Heuberger',
    title: 'Senior Fullstack Developer',
    description: 'Senior Fullstack Developer & Nuxt Ecosystem Member',
    // Absolute base for canonical and og:image - social crawlers reject
    // relative image paths, so this has to be a real origin.
    url: 'https://heuberger.dev',
    ogImage: '/img/og-image.jpg',
    socials: {
      github: 'https://github.com/Flo0806',
      linkedin: 'https://www.linkedin.com/in/flo-heuberger/',
      bluesky: 'https://bsky.app/profile/flo-heuberger.bsky.social',
      npm: 'https://www.npmjs.com/~flogersoft',
    },
    email: 'fh@flogersoft.de',
    company: {
      name: 'FH SoftDev',
      legalName: 'FH SoftDev (Florian Heuberger Software Development)',
      url: 'https://fh-softdev.de',
      foundingDate: '2016',
      locality: 'Freihung',
    },
    product: {
      name: 'Ährwerk',
      url: 'https://aehrwerk.de',
    },
  },
});
