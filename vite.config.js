import {existsSync} from 'node:fs';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
    base: './',
    define: {
        __BRAMBLE_CALL__: JSON.stringify(existsSync('public/bramble.wav'))
    },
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
