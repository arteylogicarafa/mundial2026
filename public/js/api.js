// js/api.js — Cliente API REST

const API_BASE = '/mundial2026/api';

/** Estado global de la app */
const STATE = {
    user:    null,
    grupos:  null,
    ranking: null,
};

/* ── Fetch helper ─────────────────────────────────────────── */
async function apiFetch(endpoint, options = {}) {
    const url = `${API_BASE}/${endpoint}`;
    const cfg = {
        credentials: 'include',   // enviar cookies de sesión
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
        ...options,
    };

    const res  = await fetch(url, cfg);
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
        const msg = Array.isArray(data.error)
            ? data.error.join(' ')
            : (data.error || 'Error desconocido');
        throw new Error(msg);
    }

    return data;
}

export const api = {
    // Auth
    register: (body)  => apiFetch('register.php', { method: 'POST', body: JSON.stringify(body) }),
    login:    (body)  => apiFetch('login.php',    { method: 'POST', body: JSON.stringify(body) }),
    logout:   ()      => apiFetch('logout.php',   { method: 'POST', body: '{}' }),
    perfil:   ()      => apiFetch('perfil.php'),

    // Datos
    grupos:   ()      => apiFetch('grupos.php'),
    tabla:    ()      => apiFetch('tabla.php'),
    partidos: (p = {}) => {
        const qs = new URLSearchParams(p).toString();
        return apiFetch('partidos.php' + (qs ? '?' + qs : ''));
    },
    ranking:  ()      => apiFetch('ranking.php'),

    // Acciones
    prediccion: (body) => apiFetch('prediccion.php', { method: 'POST', body: JSON.stringify(body) }),
    resultados: (body) => apiFetch('resultados.php', { method: 'POST', body: JSON.stringify(body) }),
};

export { STATE };
