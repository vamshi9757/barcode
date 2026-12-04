import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

function stripLiveServerFallback(): Plugin {
  return {
    name: 'strip-live-server-fallback',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        /\s*<!-- Fallback loader[\s\S]*?<script data-live-server-fallback>[\s\S]*?<\/script>/,
        '',
      );
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), stripLiveServerFallback()],
});
