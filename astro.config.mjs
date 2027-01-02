import { defineConfig } from 'astro/config';
import offline from './src/integrations/offline.ts';

export default defineConfig({
  // Set this to the real address once the domain is chosen: site: 'https://example.com',
  // For GitHub Pages project sites, also set base: '/repository-name'.
  // Styles travel inside each page. A page can then never appear without them, even if a
  // separate file is briefly missing while a new version spreads across the host's servers.
  build: { inlineStylesheets: 'always' },
  integrations: [offline()],
});
