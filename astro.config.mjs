import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import serviceWorker from './src/pwa/integration.ts';

export default defineConfig({
  integrations: [preact(), serviceWorker()],
  vite: {
    // MapLibre 6 runs its web worker as an ES module (see src/tools/repetidoras/RepeaterMap.tsx).
    worker: { format: 'es' },
  },
  trailingSlash: 'ignore',
});
