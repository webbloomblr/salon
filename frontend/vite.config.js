import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { site } from '../shared/site.js';

const root = fileURLToPath(new URL('..', import.meta.url));
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, '');
  const siteUrl = (env.VITE_SITE_URL || '').replace(/\/$/, '');
  const target = 'http://localhost:' + (env.PORT || '4000');
  return {
    envDir: root,
    plugins: [react(), tailwind(), {
      name: 'site-metadata',
      transformIndexHtml() {
        const image = siteUrl ? siteUrl + '/images/hero.webp' : undefined;
        const schema = {
          '@context': 'https://schema.org', '@type': 'LocalBusiness',
          name: site.name, description: 'Home haircut service in Bangalore. ' + site.description,
          url: siteUrl || undefined, image, telephone: site.phone,
          areaServed: { '@type': 'City', name: 'Bangalore' }, sameAs: [site.instagram],
        };
        return [
          { tag: 'title', children: site.name + ' | Home Haircuts in Bangalore' },
          { tag: 'meta', attrs: { name: 'description', content: site.description } },
          { tag: 'meta', attrs: { property: 'og:type', content: 'website' } },
          { tag: 'meta', attrs: { property: 'og:title', content: site.name + ' | ' + site.tagline } },
          { tag: 'meta', attrs: { property: 'og:description', content: site.description } },
          ...(image ? [
            { tag: 'meta', attrs: { property: 'og:image', content: image } },
            { tag: 'meta', attrs: { property: 'og:url', content: siteUrl } },
            { tag: 'link', attrs: { rel: 'canonical', href: siteUrl } },
          ] : []),
          { tag: 'script', attrs: { type: 'application/ld+json' }, children: JSON.stringify(schema).replace(/</g, '\\u003c') },
        ];
      },
    }],
    server: { proxy: { '/api': target } },
    preview: { proxy: { '/api': target } },
  };
});
