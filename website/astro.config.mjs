import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

// Vercel gives the main address of the project: your own domain if it has one, or the .vercel.app one.
const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export default defineConfig({
  site: domain ? `https://${domain}` : 'http://localhost:4321',
  trailingSlash: 'always',
  i18n: { defaultLocale: 'en', locales: ['en', 'es'] },
  integrations: [sitemap()],
});
