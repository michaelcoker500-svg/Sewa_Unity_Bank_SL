import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
const backendPort = Number(process.env.BANKWISE_BACKEND_PORT || 8001);
if (!Number.isInteger(backendPort) || backendPort < 1024 || backendPort > 65535) throw new Error('Invalid local backend port.');
const proxy = { '/api': `http://127.0.0.1:${backendPort}` };
export default defineConfig({ envDir: false, plugins: [react(), tailwindcss()],
  server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy },
  preview: { host: '127.0.0.1', port: 5173, strictPort: true, proxy } });
