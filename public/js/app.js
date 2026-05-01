// js/app.js — Punto de entrada principal

import { api, STATE } from './api.js';
import {
    renderInicio, renderGrupos, renderPartidos, renderRanking, renderPerfil
} from './views.js';
import { renderAdmin } from './admin.js';

/* ── Utilidades exportadas ────────────────────────────────── */
export function formatFecha(str) {
    const d = new Date(str);
    return d.toLocaleString('es-ES', {
        weekday: 'short',
        day:     '2-digit',
        month:   'short',
        hour:    '2-digit',
        minute:  '2-digit',
        timeZone: 'America/Bogota',
    });
}

export function faseLabel(fase) {
    const map = {
        'grupos':        'Grupos',
        '16avos':        '16avos de Final',
        '8avos':         'Octavos',
        'cuartos':       'Cuartos',
        'semifinal':     'Semifinal',
        'tercer_puesto': '3er Puesto',
        'final':         'FINAL',
    };
    return map[fase] || fase;
}

export function formatFase(fase) { return faseLabel(fase); }

let toastTimer = null;
export function showToast(msg, type = '') {
    let t = document.getElementById('app-toast');
    if (!t) {
        t = document.createElement('div');
        t.id = 'app-toast';
        t.className = 'toast';
        document.body.appendChild(t);
    }
    t.textContent = msg;
    t.className = `toast ${type}`;
    requestAnimationFrame(() => t.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

/* ── Auth Screen ──────────────────────────────────────────── */
function renderAuthScreen() {
    const el = document.getElementById('auth-screen');
    el.style.display = 'flex';

    el.innerHTML = `
        <div class="auth-logo">⚽ Mundial<br>2026</div>
        <div class="auth-sub">Pronósticos · Puntos · Ranking</div>
        <div class="auth-card">
            <div class="auth-tabs">
                <button class="auth-tab active" data-tab="login">Entrar</button>
                <button class="auth-tab" data-tab="register">Registrarse</button>
            </div>
            <div id="login-form">
                <div class="form-group">
                    <label class="form-label">Email</label>
                    <input class="form-input" id="login-email" type="email" placeholder="tu@email.com" autocomplete="email">
                </div>
                <div class="form-group">
                    <label class="form-label">Contraseña</label>
                    <input class="form-input" id="login-pass" type="password" placeholder="••••••••" autocomplete="current-password">
                </div>
                <button class="btn-primary" id="login-btn">ENTRAR</button>
                <div class="form-error" id="login-err"></div>
            </div>
            <div id="register-form" style="display:none">
                <div class="form-group">
                    <label class="form-label">Nombre completo</label>
                    <input class="form-input" id="reg-nombre" type="text" placeholder="Tu nombre" autocomplete="name">
                </div>
                <div class="form-group">
                    <label class="form-label">Teléfono</label>
                    <input class="form-input" id="reg-tel" type="tel" placeholder="+57 300 000 0000" autocomplete="tel">
                </div>
                <div class="form-group">
                    <label class="form-label">Email</label>
                    <input class="form-input" id="reg-email" type="email" placeholder="tu@email.com" autocomplete="email">
                </div>
                <div class="form-group">
                    <label class="form-label">Contraseña</label>
                    <input class="form-input" id="reg-pass" type="password" placeholder="Mínimo 6 caracteres" autocomplete="new-password">
                </div>
                <button class="btn-primary" id="register-btn">REGISTRARME</button>
                <div class="form-error" id="reg-err"></div>
            </div>
        </div>
    `;

    // Tab switch
    el.querySelectorAll('.auth-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            el.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const isLogin = tab.dataset.tab === 'login';
            document.getElementById('login-form').style.display    = isLogin ? '' : 'none';
            document.getElementById('register-form').style.display  = isLogin ? 'none' : '';
        });
    });

    // Login
    document.getElementById('login-btn').addEventListener('click', async () => {
        const btn = document.getElementById('login-btn');
        const err = document.getElementById('login-err');
        const email = document.getElementById('login-email').value.trim();
        const pass  = document.getElementById('login-pass').value;

        err.textContent = '';
        btn.disabled = true;
        btn.textContent = 'Entrando...';

        try {
            const data = await api.login({ email, password: pass });
            STATE.user = data.user;
            el.style.display = 'none';
            initApp();
        } catch (e) {
            err.textContent = e.message;
        } finally {
            btn.disabled = false;
            btn.textContent = 'ENTRAR';
        }
    });

    // Enter key en login
    ['login-email', 'login-pass'].forEach(id => {
        document.getElementById(id)?.addEventListener('keydown', e => {
            if (e.key === 'Enter') document.getElementById('login-btn').click();
        });
    });

    // Registro
    document.getElementById('register-btn').addEventListener('click', async () => {
        const btn   = document.getElementById('register-btn');
        const err   = document.getElementById('reg-err');

        err.textContent = '';
        btn.disabled = true;
        btn.textContent = 'Registrando...';

        try {
            const data = await api.register({
                nombre:   document.getElementById('reg-nombre').value.trim(),
                telefono: document.getElementById('reg-tel').value.trim(),
                email:    document.getElementById('reg-email').value.trim(),
                password: document.getElementById('reg-pass').value,
            });
            STATE.user = data.user;
            el.style.display = 'none';
            initApp();
            showToast(`¡Bienvenido/a, ${data.user.nombre}! 🎉`, 'success');
        } catch (e) {
            err.textContent = e.message;
        } finally {
            btn.disabled = false;
            btn.textContent = 'REGISTRARME';
        }
    });
}

/* ── Router ───────────────────────────────────────────────── */
const VIEWS = {
    inicio:   renderInicio,
    grupos:   renderGrupos,
    partidos: renderPartidos,
    ranking:  renderRanking,
    perfil:   renderPerfil,
    admin:    renderAdmin,
};

let currentView = null;

function navigate(name) {
    if (name === currentView) return;
    currentView = name;

    // Activar vista
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(`view-${name}`)?.classList.add('active');

    // Activar nav btn
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelector(`.nav-btn[data-view="${name}"]`)?.classList.add('active');

    // Actualizar hash
    history.replaceState(null, '', `#${name}`);

    // Renderizar
    VIEWS[name]?.();
}

function initApp() {
    // Actualizar header
    if (STATE.user) {
        document.getElementById('header-puntos').textContent = STATE.user.puntos ?? '0';
        document.getElementById('header-nombre').textContent = STATE.user.nombre?.split(' ')[0] ?? '';
    }

    // Mostrar botón Admin en nav solo si es administrador
    const navAdmin = document.getElementById('nav-admin');
    if (navAdmin) {
        navAdmin.style.display = STATE.user?.admin ? 'flex' : 'none';
    }

    // Nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => navigate(btn.dataset.view));
    });

    // Ruta inicial
    const hash = location.hash.replace('#', '');
    navigate(VIEWS[hash] ? hash : 'inicio');
}

/* ── Verificar sesión ─────────────────────────────────────── */
async function checkSession() {
    try {
        const data = await api.perfil();
        STATE.user = data.user;
        document.getElementById('auth-screen').style.display = 'none';
        initApp();
    } catch {
        renderAuthScreen();
    }
}

/* ── Offline detection ────────────────────────────────────── */
function handleOnlineStatus() {
    document.body.classList.toggle('offline', !navigator.onLine);
}

window.addEventListener('online',  handleOnlineStatus);
window.addEventListener('offline', handleOnlineStatus);
handleOnlineStatus();

/* ── PWA Install prompt ───────────────────────────────────── */
let deferredInstall = null;

window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstall = e;
    const banner = document.getElementById('install-banner');
    if (banner) {
        banner.classList.add('show');
        banner.querySelector('.install-btn')?.addEventListener('click', () => {
            deferredInstall.prompt();
            deferredInstall.userChoice.then(() => {
                banner.classList.remove('show');
                deferredInstall = null;
            });
        });
    }
});

/* ── Service Worker ───────────────────────────────────────── */
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js')
            .catch(err => console.warn('SW:', err));
    });
}

/* ── Boot ─────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', checkSession);
