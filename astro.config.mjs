import { defineConfig } from 'astro/config';
import offline from './src/integrations/offline.ts';

export default defineConfig({
  // Set this to the real address once the domain is chosen: site: 'https://example.com',
  // For GitHub Pages project sites, also set base: '/repository-name'.
  build: { format: 'file' }, // story.html, not story/index.html
  integrations: [offline()],
});
