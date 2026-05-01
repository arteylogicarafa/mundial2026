// js/admin.js — Panel de administrador para registrar resultados oficiales

import { api, STATE } from './api.js';
import { showToast, faseLabel } from './app.js';

/* ══════════════════════════════════════════════
   VISTA: ADMIN — Registro de resultados
══════════════════════════════════════════════ */
export async function renderAdmin() {
    const el = document.getElementById('view-admin');

    // Doble protección: verificar admin en cliente también
    if (!STATE.user?.admin) {
        el.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">🔒</div>
                <p>Acceso restringido a administradores.</p>
            </div>`;
        return;
    }

    el.innerHTML = `
        <div class="admin-header">
            <div class="section-title">⚙️ Panel Admin <span>Resultados oficiales</span></div>
        </div>

        <!-- Filtro por fase -->
        <div class="filter-tabs" id="admin-fase-tabs">
            <button class="tab-btn active" data-fase="">Pendientes</button>
            <button class="tab-btn" data-fase="grupos">Grupos</button>
            <button class="tab-btn" data-fase="16avos">16avos</button>
            <button class="tab-btn" data-fase="8avos">Octavos</button>
            <button class="tab-btn" data-fase="cuartos">Cuartos</button>
            <button class="tab-btn" data-fase="semifinal">Semis</button>
            <button class="tab-btn" data-fase="tercer_puesto">3er Puesto</button>
            <button class="tab-btn" data-fase="final">Final</button>
        </div>

        <div id="admin-lista">
            <div class="loading"><div class="spinner"></div>Cargando partidos...</div>
        </div>
    `;

    // Cargar partidos pendientes por defecto
    cargarPartidosAdmin('pendientes');

    document.getElementById('admin-fase-tabs').addEventListener('click', e => {
        const btn = e.target.closest('.tab-btn');
        if (!btn) return;
        document.querySelectorAll('#admin-fase-tabs .tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        cargarPartidosAdmin(btn.dataset.fase || 'pendientes');
    });
}

/* ── Cargar partidos según filtro ── */
async function cargarPartidosAdmin(filtro) {
    const lista = document.getElementById('admin-lista');
    lista.innerHTML = '<div class="loading"><div class="spinner"></div>Cargando...</div>';

    try {
        // Traer todos o filtrar por fase
        const params = (filtro && filtro !== 'pendientes') ? { fase: filtro } : {};
        const data   = await api.partidos(params);
        let partidos = data.partidos;

        // Filtro "Pendientes": sin resultado y con fecha pasada
        if (filtro === 'pendientes') {
            const ahora = new Date();
            partidos = partidos.filter(p =>
                !p.resultado && new Date(p.fecha) <= ahora
            );
        }

        if (!partidos.length) {
            lista.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">${filtro === 'pendientes' ? '✅' : '📋'}</div>
                    <p>${filtro === 'pendientes'
                        ? '¡No hay partidos pendientes de resultado!'
                        : 'No hay partidos en esta fase.'}</p>
                </div>`;
            return;
        }

        lista.innerHTML = partidos.map(p => renderAdminCard(p)).join('');
        attachAdminListeners(lista);

    } catch (e) {
        lista.innerHTML = `<p style="color:var(--red);padding:8px;font-size:.85rem">${e.message}</p>`;
    }
}

/* ── Card de partido para admin ── */
function renderAdminCard(p) {
    const nombre1 = p.equipo1?.nombre && p.equipo1.nombre !== 'Por definir'
        ? p.equipo1.nombre
        : (p.descripcion?.split(' vs ')[0] || 'Equipo 1');
    const nombre2 = p.equipo2?.nombre && p.equipo2.nombre !== 'Por definir'
        ? p.equipo2.nombre
        : (p.descripcion?.split(' vs ')[1] || 'Equipo 2');

    const iso1 = p.equipo1?.iso || '';
    const iso2 = p.equipo2?.iso || '';

    const fecha = new Date(p.fecha).toLocaleString('es-ES', {
        weekday: 'short', day: '2-digit', month: 'short',
        hour: '2-digit', minute: '2-digit',
        timeZone: 'America/Bogota'
    });

    const fase = faseLabel(p.fase);
    const numLabel = p.grupo ? ` · Gr.${p.grupo}` : p.num_partido ? ` #${p.num_partido}` : '';

    // Si ya tiene resultado: mostrar badge y botón editar
    if (p.resultado) {
        return `
            <div class="admin-card admin-card--done" data-id="${p.id}">
                <div class="admin-card-meta">
                    <span class="fase-badge">${fase}${numLabel}</span>
                    <span style="font-size:.7rem;color:var(--text-muted)">${fecha}</span>
                </div>
                <div class="admin-match">
                    <div class="admin-team">
                        ${flagAdminImg(iso1)}
                        <span>${nombre1}</span>
                    </div>
                    <div class="admin-score-display">
                        <span class="admin-result-badge">
                            ${p.resultado.goles1} — ${p.resultado.goles2}
                        </span>
                        <span class="resultado-ok-badge">✓ Registrado</span>
                    </div>
                    <div class="admin-team admin-team--right">
                        <span>${nombre2}</span>
                        ${flagAdminImg(iso2)}
                    </div>
                </div>
                <div class="admin-card-footer">
                    <button class="btn-editar-resultado" data-partido-id="${p.id}"
                        data-g1="${p.resultado.goles1}" data-g2="${p.resultado.goles2}">
                        ✏️ Editar resultado
                    </button>
                    <span style="font-size:.7rem;color:var(--text-muted)">📍 ${p.estadio || ''}</span>
                </div>
            </div>`;
    }

    // Sin resultado: mostrar formulario de entrada
    return `
        <div class="admin-card admin-card--pending" data-id="${p.id}">
            <div class="admin-card-meta">
                <span class="fase-badge ${p.fase === 'final' ? 'final-b' : ''}">${fase}${numLabel}</span>
                <span style="font-size:.7rem;color:var(--text-muted)">${fecha}</span>
            </div>
            <div class="admin-match">
                <div class="admin-team">
                    ${flagAdminImg(iso1)}
                    <span>${nombre1}</span>
                </div>
                <div class="admin-score-input">
                    <input class="admin-input" type="number" min="0" max="20"
                        placeholder="0" inputmode="numeric"
                        id="g1-${p.id}" aria-label="Goles ${nombre1}">
                    <span class="admin-dash">—</span>
                    <input class="admin-input" type="number" min="0" max="20"
                        placeholder="0" inputmode="numeric"
                        id="g2-${p.id}" aria-label="Goles ${nombre2}">
                </div>
                <div class="admin-team admin-team--right">
                    <span>${nombre2}</span>
                    ${flagAdminImg(iso2)}
                </div>
            </div>
            <div class="admin-card-footer">
                <button class="btn-registrar-resultado btn-primary-sm"
                    data-partido-id="${p.id}"
                    data-nombre1="${nombre1}"
                    data-nombre2="${nombre2}">
                    ✅ Registrar resultado
                </button>
                <span style="font-size:.7rem;color:var(--text-muted)">📍 ${p.estadio || ''}</span>
            </div>
        </div>`;
}

/* ── Bandera pequeña para admin ── */
function flagAdminImg(iso) {
    if (!iso) return `<span class="admin-flag-placeholder">🏳</span>`;
    return `<img
        src="https://flagcdn.com/w48/${iso.toLowerCase()}.png"
        width="28" height="19"
        alt="${iso}"
        loading="lazy"
        style="border-radius:3px;object-fit:cover;box-shadow:0 1px 3px rgba(0,0,0,.15)"
        onerror="this.style.display='none'">`;
}

/* ── Listeners de botones de registro ── */
function attachAdminListeners(container) {
    // Botón registrar resultado
    container.querySelectorAll('.btn-registrar-resultado').forEach(btn => {
        btn.addEventListener('click', () => abrirModal(btn));
    });

    // Botón editar resultado ya registrado
    container.querySelectorAll('.btn-editar-resultado').forEach(btn => {
        btn.addEventListener('click', () => {
            const card = btn.closest('.admin-card');
            const pid  = parseInt(btn.dataset.partidoId);
            const g1   = btn.dataset.g1;
            const g2   = btn.dataset.g2;
            // Rellenar inputs y cambiar a modo edición
            card.querySelector(`#g1-${pid}`) || abrirModalEditar(pid, g1, g2, card);
        });
    });
}

/* ── Modal de confirmación ── */
function abrirModal(btn) {
    const pid     = parseInt(btn.dataset.partidoId);
    const nombre1 = btn.dataset.nombre1;
    const nombre2 = btn.dataset.nombre2;
    const g1Input = document.getElementById(`g1-${pid}`);
    const g2Input = document.getElementById(`g2-${pid}`);

    const g1 = g1Input?.value;
    const g2 = g2Input?.value;

    if (g1 === '' || g2 === '' || g1 === null || g2 === null) {
        showToast('Ingresa ambos marcadores', 'error');
        g1Input?.focus();
        return;
    }

    // Crear modal de confirmación
    const existing = document.getElementById('admin-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'admin-modal';
    modal.className = 'admin-modal-overlay';
    modal.innerHTML = `
        <div class="admin-modal">
            <div class="admin-modal-title">⚽ Confirmar resultado</div>
            <div class="admin-modal-body">
                <div class="admin-modal-match">
                    <span class="admin-modal-team">${nombre1}</span>
                    <span class="admin-modal-score">${g1} — ${g2}</span>
                    <span class="admin-modal-team">${nombre2}</span>
                </div>
                <p class="admin-modal-warn">
                    ⚠️ Esto calculará los puntos de todos los participantes automáticamente.
                    Esta acción no se puede deshacer fácilmente.
                </p>
            </div>
            <div class="admin-modal-actions">
                <button class="btn-modal-cancel">Cancelar</button>
                <button class="btn-modal-confirm" id="btn-modal-confirmar">
                    ✅ Confirmar y calcular puntos
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    requestAnimationFrame(() => modal.classList.add('show'));

    // Cancelar
    modal.querySelector('.btn-modal-cancel').addEventListener('click', () => cerrarModal());
    modal.addEventListener('click', e => { if (e.target === modal) cerrarModal(); });

    // Confirmar
    modal.querySelector('#btn-modal-confirmar').addEventListener('click', async () => {
        const confirmBtn = modal.querySelector('#btn-modal-confirmar');
        confirmBtn.disabled = true;
        confirmBtn.textContent = 'Procesando...';

        try {
            const res = await api.resultados({
                partido_id: pid,
                goles1: parseInt(g1),
                goles2: parseInt(g2),
            });

            cerrarModal();
            showToast(`✅ ${res.msg}`, 'success');

            // Refrescar la lista
            const tabActiva = document.querySelector('#admin-fase-tabs .tab-btn.active');
            cargarPartidosAdmin(tabActiva?.dataset.fase || 'pendientes');

        } catch (e) {
            showToast(e.message, 'error');
            confirmBtn.disabled = false;
            confirmBtn.textContent = '✅ Confirmar y calcular puntos';
        }
    });
}

function cerrarModal() {
    const modal = document.getElementById('admin-modal');
    if (!modal) return;
    modal.classList.remove('show');
    setTimeout(() => modal.remove(), 250);
}
