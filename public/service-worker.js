// service-worker.js — Mundial 2026

const CACHE_NAME    = 'mundial2026-v1.0';
const CACHE_API     = 'mundial2026-api-v1.0';

const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/css/app.css',
    '/js/app.js',
    '/js/api.js',
    '/js/views.js',
    '/manifest.json',
];

// ── Install ────────────────────────────────────────────────
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => cache.addAll(STATIC_ASSETS))
    );
    self.skipWaiting();
});

// ── Activate ───────────────────────────────────────────────
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys
                    .filter(k => k !== CACHE_NAME && k !== CACHE_API)
                    .map(k => caches.delete(k))
            )
        )
    );
    self.clients.claim();
});

// ── Fetch ──────────────────────────────────────────────────
self.addEventListener('fetch', event => {
    const { request } = event;
    const url = new URL(request.url);

    // API GET → network-first con fallback a caché
    if (url.pathname.startsWith('/api/') && request.method === 'GET') {
        event.respondWith(networkFirstAPI(request));
        return;
    }

    // API POST → solo network (nunca cachear mutaciones)
    if (url.pathname.startsWith('/api/') && request.method === 'POST') {
        event.respondWith(fetch(request));
        return;
    }

    // Assets estáticos → cache-first
    event.respondWith(cacheFirstStatic(request));
});

async function networkFirstAPI(request) {
    try {
        const response = await fetch(request.clone());
        if (response.ok) {
            const cache = await caches.open(CACHE_API);
            cache.put(request, response.clone());
        }
        return response;
    } catch {
        const cached = await caches.match(request);
        return cached || new Response(
            JSON.stringify({ error: 'Sin conexión', offline: true }),
            { headers: { 'Content-Type': 'application/json' } }
        );
    }
}

async function cacheFirstStatic(request) {
    const cached = await caches.match(request);
    if (cached) return cached;

    try {
        const response = await fetch(request.clone());
        if (response.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, response.clone());
        }
        return response;
    } catch {
        // Offline fallback para navegación
        const fallback = await caches.match('/index.html');
        return fallback || new Response('Sin conexión', { status: 503 });
    }
}
