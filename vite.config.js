import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' : le dossier dist fonctionne aussi dans un sous-dossier (ex. localhost/ticket/)
export default defineConfig({ base: './', plugins: [react()] });
