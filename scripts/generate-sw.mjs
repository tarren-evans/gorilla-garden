import {
    readdirSync,
    readFileSync,
    writeFileSync,
    existsSync
} from 'node:fs';

import {
    resolve,
    relative,
    join,
    dirname,
    sep
} from 'node:path';

import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = resolve(
    dirname(fileURLToPath(import.meta.url)),
    '..'
);

const dist = join(root, 'dist');

if (!existsSync(join(dist, 'index.html'))) {
    throw new Error('Production index.html is missing.');
}

function collectFiles(directory) {
    const files = [];

    for (const entry of readdirSync(directory, {
        withFileTypes: true
    })) {
        const absolute = join(directory, entry.name);

        if (entry.isDirectory()) {
            files.push(...collectFiles(absolute));
        } else if (entry.isFile()) {
            const path = relative(dist, absolute)
                .split(sep)
                .join('/');

            if (path !== 'sw.js') {
                files.push(path);
            }
        } else {
            throw new Error(`Unsupported build entry: ${absolute}`);
        }
    }

    return files;
}

const files = collectFiles(dist).sort();

const required = [
    'index.html',
    'manifest.webmanifest',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/icon-maskable-512.png',
    'icons/apple-touch-icon.png',
    'icons/favicon.png'
];

for (const path of required) {
    if (!files.includes(path)) {
        throw new Error(`Required production asset missing: ${path}`);
    }
}

if (!files.some(path => /^assets\/.+\.js$/.test(path))) {
    throw new Error('Production JavaScript is missing.');
}

if (!files.some(path => /^assets\/.+\.css$/.test(path))) {
    throw new Error('Production CSS is missing.');
}

const records = files.map(path => ({
    path,
    sha256: createHash('sha256')
        .update(readFileSync(join(dist, path)))
        .digest('hex')
}));

const version = createHash('sha256')
    .update(readFileSync(fileURLToPath(import.meta.url)))
    .update(JSON.stringify(records))
    .digest('hex')
    .slice(0, 24);

const worker = `
'use strict';

const CACHE_PREFIX =
    'gorilla-garden:' + self.registration.scope + ':';

const CACHE_NAME = CACHE_PREFIX + '${version}';

const ASSETS = ${JSON.stringify(records, null, 4)};

const SCOPE = self.registration.scope;

const INDEX_URL = new URL('index.html', SCOPE).href;

const ASSET_URLS = new Set(
    ASSETS.map(asset => new URL(asset.path, SCOPE).href)
);

async function verifyResponse(response, expected) {
    if (!response.ok || response.type === 'opaque') {
        throw new Error('Invalid response for ' + expected.path);
    }

    const bytes = await response.clone().arrayBuffer();

    const digest = await crypto.subtle.digest(
        'SHA-256',
        bytes
    );

    const actual = Array.from(new Uint8Array(digest))
        .map(value => value.toString(16).padStart(2, '0'))
        .join('');

    if (actual !== expected.sha256) {
        throw new Error('Asset integrity mismatch: ' + expected.path);
    }
}

async function cacheIsComplete(cache) {
    for (const asset of ASSETS) {
        const url = new URL(asset.path, SCOPE).href;
        const response = await cache.match(url);

        if (!response) {
            return false;
        }

        try {
            await verifyResponse(response, asset);
        } catch {
            return false;
        }
    }

    return true;
}

function isApplicationCache(name) {
    if (!name.startsWith(CACHE_PREFIX)) {
        return false;
    }

    return /^[a-f0-9]{24}$/.test(
        name.slice(CACHE_PREFIX.length)
    );
}

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);

        if (await cacheIsComplete(cache)) {
            return;
        }

        try {
            for (const asset of ASSETS) {
                const url = new URL(asset.path, SCOPE).href;

                const response = await fetch(url, {
                    cache: 'reload',
                    credentials: 'same-origin'
                });

                await verifyResponse(response, asset);
                await cache.put(url, response);
            }

            if (!(await cacheIsComplete(cache))) {
                throw new Error('Installed cache is incomplete.');
            }
        } catch (error) {
            await caches.delete(CACHE_NAME);
            throw error;
        }
    })());
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);

        if (!(await cacheIsComplete(cache))) {
            throw new Error('Cannot activate an incomplete cache.');
        }

        const names = await caches.keys();

        const previous = names.filter(name =>
            isApplicationCache(name) &&
            name !== CACHE_NAME
        );

        const obsolete = previous.slice(
            0,
            Math.max(0, previous.length - 1)
        );

        await Promise.all(
            obsolete.map(name => caches.delete(name))
        );

        await self.clients.claim();
    })());
});

self.addEventListener('fetch', event => {
    const request = event.request;

    if (request.method !== 'GET') {
        return;
    }

    const url = new URL(request.url);

    if (
        url.origin !== self.location.origin ||
        !url.href.startsWith(SCOPE)
    ) {
        return;
    }

    if (request.mode === 'navigate') {
        const scopeURL = new URL(SCOPE);

        if (
            url.pathname !== scopeURL.pathname &&
            url.pathname !== new URL(INDEX_URL).pathname
        ) {
            return;
        }

        event.respondWith((async () => {
            const cache = await caches.open(CACHE_NAME);
            const response = await cache.match(INDEX_URL);

            return response || fetch(request);
        })());

        return;
    }

    if (!ASSET_URLS.has(url.href)) {
        return;
    }

    event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);
        const response = await cache.match(url.href);

        return response || fetch(request);
    })());
});
`;

writeFileSync(
    join(dist, 'sw.js'),
    worker.trimStart(),
    'utf8'
);

console.log('[Gorilla Garden] Cache version:', version);
console.log('[Gorilla Garden] Cached resources:', files.length);

for (const record of records) {
    console.log(record.path, record.sha256);
}