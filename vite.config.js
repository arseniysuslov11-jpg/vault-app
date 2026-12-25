import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  preview: {
    allowedHosts: [
      'vault-app-production-7ef88b8e.up.railway.app'
    ],
    host: '0.0.0.0'
  }
});
