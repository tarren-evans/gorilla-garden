import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
    base: './',
    server: {
        // Keep ongoing playtests alive while source files are being edited.
        hmr: mode !== 'playtest',
        host: '127.0.0.1',
        port: 5175,
        strictPort: true
    },
    preview: {
        host: '127.0.0.1',
        port: 5175,
        strictPort: true
    }
}));
