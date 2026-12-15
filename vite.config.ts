import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const rawBase = process.env.VITE_BASE_PATH?.trim() || '/';
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          if (base !== '/' && fs.existsSync(distDir)) {
            const rewriteFile = (filePath: string) => {
              const content = fs.readFileSync(filePath, 'utf8');
              const updated = content
                .replaceAll('"/assets/aistudio/', `"${base}assets/aistudio/`)
                .replaceAll("'/assets/aistudio/", `'${base}assets/aistudio/`)
                .replaceAll('`/assets/aistudio/', `\`${base}assets/aistudio/`)
                .replaceAll('(/assets/aistudio/', `(${base}assets/aistudio/`);
              if (updated !== content) {
                fs.writeFileSync(filePath, updated, 'utf8');
              }
            };
            const indexHtml = path.join(distDir, 'index.html');
            if (fs.existsSync(indexHtml)) {
              rewriteFile(indexHtml);
            }
            const assetsDir = path.join(distDir, 'assets');
            if (fs.existsSync(assetsDir)) {
              for (const entry of fs.readdirSync(assetsDir)) {
                if (entry.endsWith('.js') || entry.endsWith('.css')) {
                  rewriteFile(path.join(assetsDir, entry));
                }
              }
            }
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules/firebase')) return 'vendor-firebase';
            if (id.includes('node_modules/motion') || id.includes('node_modules/framer-motion')) {
              return 'vendor-motion';
            }
            if (id.includes('node_modules/lucide-react')) return 'vendor-icons';
            if (id.includes('node_modules/react')) return 'vendor-react';
            return undefined;
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
