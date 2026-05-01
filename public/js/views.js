// js/views.js — Vistas completas con tabla, pronósticos completos y banderas

import { api, STATE } from './api.js';
import { showToast, formatFecha, faseLabel } from './app.js';

/* ══════════════════════════════════════════════
   VISTA: INICIO
══════════════════════════════════════════════ */
export async function renderInicio() {
    const el = document.getElementById('view-inicio');
    el.innerHTML = `
        <div class="hero-banner">
            <h2>🏆 Copa del Mundo<br><em>FIFA 2026™</em></h2>
            <p>Pronostica todos los partidos, acumula puntos y sube al ranking.</p>
            <div class="countdown-chip" id="countdown">⏳ Calculando...</div>
        </div>
        <div class="offline-banner">📡 Sin conexión — mostrando datos guardados</div>
        <div id="install-banner" class="install-banner">
            <span>📱 Instala la app para acceso rápido</span>
            <button class="install-btn">Instalar</button>
        </div>
        <div id="stats-progress"></div>
        <div class="section-title">Próximos partidos</div>
        <div id="proximos-container"><div class="loading"><div class="spinner"></div>Cargando...</div></div>
    `;

    iniciarCountdown();

    try {
        const data  = await api.partidos();
        const ahora = new Date();
        const todos = data.partidos;

        // Barra de progreso de pronósticos
        const conPred = todos.filter(p => p.prediccion).length;
        const abiertos = todos.filter(p => !p.resultado && !p.bloqueado).length;
        const total    = todos.length;
        renderProgress(document.getElementById('stats-progress'), conPred, total, abiertos);

        // Próximos sin resultado (máx 6)
        const proximos = todos
            .filter(p => !p.resultado && new Date(p.fecha) >= ahora)
            .slice(0, 6);

        const cont = document.getElementById('proximos-container');
        if (!proximos.length) {
            cont.innerHTML = '<div class="empty-state"><div class="empty-icon">🏁</div><p>No hay partidos próximos.</p></div>';
        } else {
            cont.innerHTML = proximos.map(p => renderPartidoCard(p)).join('');
            attachPredListeners(cont);
        }
    } catch (e) {
        document.getElementById('proximos-container').innerHTML =
            `<p style="color:var(--red);font-size:.82rem;padding:8px">${e.message}</p>`;
    }
}

function renderProgress(el, conPred, total, abiertos) {
    const pct = total > 0 ? Math.round((conPred / total) * 100) : 0;
    el.innerHTML = `
        <div class="pred-progress">
            <div class="pred-progress-label">
                <span>Pronósticos completados</span>
                <strong>${conPred} / ${total}</strong>
            </div>
            <div class="progress-bar">
                <div class="progress-fill" style="width:${pct}%"></div>
            </div>
            <div style="font-size:.72rem;color:var(--text-muted);margin-top:5px">
                ${abiertos > 0 ? `⚠️ ${abiertos} partido(s) aún sin tu pronóstico` : '✅ ¡Todos tus pronósticos están al día!'}
            </div>
        </div>`;
}

let countdownTimer = null;
function iniciarCountdown() {
    if (countdownTimer) clearInterval(countdownTimer);
    const actualizar = () => {
        const el = document.getElementById('countdown');
        if (!el) { clearInterval(countdownTimer); return; }
        const diff = new Date('2026-06-11T20:00:00Z') - new Date();
        if (diff <= 0) { el.textContent = '🟢 ¡El Mundial ya comenzó!'; return; }
        const d = Math.floor(diff / 86400000);
        const h = Math.floor((diff % 86400000) / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        el.textContent = `⏳ Faltan ${d}d ${h}h ${m}m ${s}s`;
    };
    actualizar();
    countdownTimer = setInterval(actualizar, 1000);
}

/* ══════════════════════════════════════════════
   VISTA: GRUPOS — Tabla de posiciones + Partidos
══════════════════════════════════════════════ */
export async function renderGrupos() {
    const el = document.getElementById('view-grupos');
    el.innerHTML = `
        <div class="section-title">Tabla de Posiciones</div>
        <div class="leyenda-tabla">
            <div class="leyenda-item"><div class="leyenda-dot" style="background:rgba(22,163,74,.25)"></div>Clasificado directo</div>
            <div class="leyenda-item"><div class="leyenda-dot" style="background:rgba(37,99,235,.15)"></div>Posible clasificado</div>
            <div class="leyenda-item" style="font-style:italic">💛 = basado en tus pronósticos</div>
        </div>
        <div id="tabla-container"><div class="loading"><div class="spinner"></div>Cargando...</div></div>
        <div class="section-title" style="margin-top:16px">Partidos por Grupo</div>
        <div class="grupos-tabs" id="grupos-tabs"></div>
        <div id="grupo-partidos-list"></div>
    `;

    try {
        // Cargar tablas y grupos en paralelo
        const [tablaData, gruposData] = await Promise.all([
            api.tabla(),
            STATE.grupos ? Promise.resolve({ grupos: STATE.grupos }) : api.grupos()
        ]);

        if (!STATE.grupos) STATE.grupos = gruposData.grupos;

        // Renderizar tablas
        const tabCont = document.getElementById('tabla-container');
        tabCont.innerHTML = tablaData.tablas.map(t => renderTablaGrupo(t)).join('');

        // Tabs de grupos para partidos
        const tabs = document.getElementById('grupos-tabs');
        tabs.innerHTML = STATE.grupos.map((g, i) => `
            <button class="grupo-tab ${i === 0 ? 'active' : ''}" data-grupo="${g.nombre}">
                Gr. ${g.nombre}
            </button>
        `).join('');

        tabs.addEventListener('click', e => {
            const btn = e.target.closest('.grupo-tab');
            if (!btn) return;
            tabs.querySelectorAll('.grupo-tab').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            cargarPartidosGrupo(btn.dataset.grupo);
        });

        // Cargar primer grupo
        cargarPartidosGrupo(STATE.grupos[0].nombre);

    } catch (e) {
        document.getElementById('tabla-container').innerHTML =
            `<p style="color:var(--red);font-size:.82rem;padding:8px">${e.message}</p>`;
    }
}

function renderTablaGrupo(t) {
    // Detectar si hay datos reales o solo predicciones
    const tieneReales = t.equipos.some(e => e.fuente === 'real');
    const tienePredicciones = t.equipos.some(e => e.fuente === 'prediccion');
    const sinDatos = t.equipos.every(e => e.fuente === 'sin_datos' || e.pj === 0);

    let fuenteLabel = '';
    if (sinDatos) fuenteLabel = 'Sin pronósticos';
    else if (tieneReales && tienePredicciones) fuenteLabel = 'Real + pronósticos';
    else if (tieneReales) fuenteLabel = 'Resultados oficiales';
    else fuenteLabel = '💛 Tus pronósticos';

    const filas = t.equipos.map((e, i) => {
        const cls = i === 0 ? 'clasificado-1' : i === 1 ? 'clasificado-2' : '';
        const posCls = i === 0 ? 'pos-1' : i === 1 ? 'pos-2' : '';
        const dgStr = e.dg > 0 ? `<span class="dg-pos">+${e.dg}</span>`
                    : e.dg < 0 ? `<span class="dg-neg">${e.dg}</span>`
                    : `<span style="color:var(--text-dim)">0</span>`;
        return `
            <tr class="${cls}">
                <td>
                    <div class="tabla-equipo">
                        <span class="tabla-pos-num ${posCls}">${i + 1}</span>
                        <span class="flag-sm">${e.bandera}</span>
                        <span style="font-size:.8rem">${e.nombre}</span>
                    </div>
                </td>
                <td>${e.pj}</td>
                <td>${e.pg}</td>
                <td>${e.pe}</td>
                <td>${e.pp}</td>
                <td>${e.gf}:${e.gc}</td>
                <td>${dgStr}</td>
                <td class="pts-col">${e.pts}</td>
            </tr>`;
    }).join('');

    return `
        <div class="tabla-grupo">
            <div class="tabla-grupo-header">
                GRUPO ${t.grupo}
                <span class="fuente-badge">${fuenteLabel}</span>
            </div>
            <table class="tabla-pos">
                <thead>
                    <tr>
                        <th>Equipo</th>
                        <th>PJ</th><th>PG</th><th>PE</th><th>PP</th>
                        <th>GF:GC</th><th>DG</th><th>PTS</th>
                    </tr>
                </thead>
                <tbody>${filas}</tbody>
            </table>
        </div>`;
}

async function cargarPartidosGrupo(grupo) {
    const cont = document.getElementById('grupo-partidos-list');
    cont.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
    try {
        const data = await api.partidos({ fase: 'grupos', grupo });
        if (!data.partidos.length) {
            cont.innerHTML = '<div class="empty-state"><p>Sin partidos.</p></div>';
            return;
        }
        cont.innerHTML = data.partidos.map(p => renderPartidoCard(p)).join('');
        attachPredListeners(cont);
    } catch (e) {
        cont.innerHTML = `<p style="color:var(--red);font-size:.82rem;padding:8px">${e.message}</p>`;
    }
}

/* ══════════════════════════════════════════════
   VISTA: PARTIDOS — Todas las fases incluyendo eliminatorias
══════════════════════════════════════════════ */
export async function renderPartidos() {
    const el = document.getElementById('view-partidos');
    el.innerHTML = `
        <div class="section-title">Pronósticos</div>
        <div class="filter-tabs" id="fase-tabs">
            <button class="tab-btn active" data-fase="">Todos</button>
            <button class="tab-btn" data-fase="grupos">Grupos</button>
            <button class="tab-btn" data-fase="16avos">16avos</button>
            <button class="tab-btn" data-fase="8avos">Octavos</button>
            <button class="tab-btn" data-fase="cuartos">Cuartos</button>
            <button class="tab-btn" data-fase="semifinal">Semis</button>
            <button class="tab-btn" data-fase="tercer_puesto">3er Puesto</button>
            <button class="tab-btn" data-fase="final">Final</button>
        </div>
        <div id="partidos-list"><div class="loading"><div class="spinner"></div>Cargando...</div></div>
    `;

    cargarPartidosFase('');

    document.getElementById('fase-tabs').addEventListener('click', e => {
        const btn = e.target.closest('.tab-btn');
        if (!btn) return;
        document.querySelectorAll('#fase-tabs .tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        cargarPartidosFase(btn.dataset.fase);
    });
}

async function cargarPartidosFase(fase) {
    const list = document.getElementById('partidos-list');
    list.innerHTML = '<div class="loading"><div class="spinner"></div>Cargando...</div>';
    try {
        const params = fase ? { fase } : {};
        const data   = await api.partidos(params);
        if (!data.partidos.length) {
            list.innerHTML = '<div class="empty-state"><div class="empty-icon">📋</div><p>No hay partidos en esta fase.</p></div>';
            return;
        }
        list.innerHTML = data.partidos.map(p => renderPartidoCard(p)).join('');
        attachPredListeners(list);
    } catch (e) {
        list.innerHTML = `<p style="color:var(--red);font-size:.82rem;padding:8px">${e.message}</p>`;
    }
}

/* ══════════════════════════════════════════════
   VISTA: RANKING
══════════════════════════════════════════════ */
export async function renderRanking() {
    const el = document.getElementById('view-ranking');
    el.innerHTML = `
        <div class="section-title">🏆 Ranking</div>
        <div id="ranking-container"><div class="loading"><div class="spinner"></div>Cargando...</div></div>
    `;

    try {
        const { ranking } = await api.ranking();
        const cont  = document.getElementById('ranking-container');

        if (!ranking.length) {
            cont.innerHTML = '<div class="empty-state"><div class="empty-icon">🏆</div><p>Aún no hay puntuaciones registradas.</p></div>';
            return;
        }

        const meName = STATE.user?.nombre;
        const top3   = ranking.slice(0, 3);

        // Podio visual
        const ordenPodio = top3.length >= 3 ? [top3[1], top3[0], top3[2]] : top3;
        const posReal    = (u) => top3.indexOf(u) + 1;

        const podioHTML = `
            <div class="podio">
                ${ordenPodio.map(u => {
                    const pos = posReal(u);
                    const medal = ['🥇','🥈','🥉'][pos - 1];
                    const ini = (u.nombre || '?').split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase();
                    return `
                        <div class="podio-item pos-${pos}">
                            <span style="font-size:1.3rem">${medal}</span>
                            <div class="podio-avatar">${ini}</div>
                            <div class="podio-nombre">${u.nombre}</div>
                            <div class="podio-pts">${u.puntos} pts</div>
                            <div class="podio-base"></div>
                        </div>`;
                }).join('')}
            </div>`;

        const tablaHTML = `
            <div class="card" style="padding:0;overflow:hidden">
                <table class="rank-table">
                    <tbody>
                    ${ranking.map((u, i) => `
                        <tr class="${u.nombre === meName ? 'rank-me' : ''}">
                            <td class="rank-pos">${i + 1}</td>
                            <td class="rank-name">${u.nombre === meName ? '⭐ ' : ''}${u.nombre}</td>
                            <td style="font-size:.7rem;color:var(--text-muted);white-space:nowrap">${u.aciertos}✓ / ${u.total_pronosticos}</td>
                            <td class="rank-pts">${u.puntos}</td>
                        </tr>`).join('')}
                    </tbody>
                </table>
            </div>`;

        cont.innerHTML = podioHTML + tablaHTML;

    } catch (e) {
        document.getElementById('ranking-container').innerHTML =
            `<p style="color:var(--red);font-size:.82rem;padding:8px">${e.message}</p>`;
    }
}

/* ══════════════════════════════════════════════
   VISTA: PERFIL
══════════════════════════════════════════════ */
export async function renderPerfil() {
    const el = document.getElementById('view-perfil');
    el.innerHTML = `<div class="loading"><div class="spinner"></div>Cargando...</div>`;

    try {
        const { user } = await api.perfil();
        const ini = user.nombre.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase();

        el.innerHTML = `
            <div class="section-title">Mi Perfil</div>
            <div class="perfil-hero">
                <div class="perfil-avatar">${ini}</div>
                <div class="perfil-nombre">${user.nombre}</div>
                <div class="perfil-email">${user.email}</div>
                <div class="stats-grid">
                    <div class="stat-box"><div class="stat-val">${user.puntos}</div><div class="stat-lbl">Puntos</div></div>
                    <div class="stat-box"><div class="stat-val">#${user.posicion}</div><div class="stat-lbl">Posición</div></div>
                    <div class="stat-box"><div class="stat-val">${user.aciertos}</div><div class="stat-lbl">Aciertos</div></div>
                </div>
            </div>
            <div class="card">
                <div style="font-size:.75rem;color:var(--text-muted);margin-bottom:10px;font-weight:600;text-transform:uppercase;letter-spacing:.5px">Información</div>
                <div style="font-size:.85rem;line-height:2.2;color:var(--text)">
                    📱 ${user.telefono}<br>
                    📅 Miembro desde ${new Date(user.miembro_desde).toLocaleDateString('es-ES', {day:'2-digit',month:'long',year:'numeric'})}<br>
                    🎯 ${user.total_pred} pronósticos registrados de 104 partidos<br>
                    ✅ ${user.aciertos} aciertos exactos
                </div>
            </div>
            <div class="card">
                <div style="font-size:.75rem;color:var(--text-muted);margin-bottom:8px;font-weight:600;text-transform:uppercase;letter-spacing:.5px">Sistema de puntos</div>
                <div style="font-size:.8rem;color:var(--text-muted);line-height:2">
                    Grupos: <strong style="color:var(--primary)">1 pt</strong> &nbsp;·&nbsp;
                    16avos: <strong style="color:var(--primary)">2 pts</strong> &nbsp;·&nbsp;
                    Octavos: <strong style="color:var(--primary)">3 pts</strong><br>
                    Cuartos: <strong style="color:var(--primary)">4 pts</strong> &nbsp;·&nbsp;
                    Semis: <strong style="color:var(--primary)">5 pts</strong> &nbsp;·&nbsp;
                    Final: <strong style="color:var(--amber)">10 pts</strong>
                </div>
            </div>
            <button class="btn-logout" id="btn-logout">Cerrar sesión</button>
        `;

        document.getElementById('btn-logout').addEventListener('click', async () => {
            try { await api.logout(); } catch {}
            STATE.user = null;
            location.reload();
        });

    } catch (e) {
        el.innerHTML = `<p style="color:var(--red);padding:8px">${e.message}</p>`;
    }
}

/* ══════════════════════════════════════════════
   CARD DE PARTIDO — reutilizable
══════════════════════════════════════════════ */
export function renderPartidoCard(p) {
    const fecha = formatFecha(p.fecha);
    const fase  = faseLabel(p.fase);
    const esFinal = p.fase === 'final';
    const esElim  = !['grupos'].includes(p.fase);

    // Nombres de equipos para partidos sin definir (eliminatorias)
    const nombre1 = p.equipo1?.nombre && p.equipo1.nombre !== 'Por definir'
        ? p.equipo1.nombre
        : (p.descripcion ? p.descripcion.split(' vs ')[0] : 'Por definir');
    const nombre2 = p.equipo2?.nombre && p.equipo2.nombre !== 'Por definir'
        ? p.equipo2.nombre
        : (p.descripcion ? p.descripcion.split(' vs ')[1] : 'Por definir');

    const bandera1 = (p.equipo1?.bandera && p.equipo1.bandera !== '⚽') ? p.equipo1.bandera : '🏳️';
    const bandera2 = (p.equipo2?.bandera && p.equipo2.bandera !== '⚽') ? p.equipo2.bandera : '🏳️';

    const faseBadgeCls = esFinal ? 'final-b' : esElim ? 'elim' : '';
    const numLabel = p.grupo ? ` · Gr.${p.grupo}` : p.num_partido ? ` #${p.num_partido}` : '';

    // Área central: resultado real o VS
    const vsArea = p.resultado
        ? `<div class="resultado-badge">${p.resultado.goles1} - ${p.resultado.goles2}</div>`
        : `<div class="vs-label">VS</div>`;

    // Sección inferior: pronóstico
    let predSection = '';

    if (p.resultado) {
        if (p.prediccion) {
            const ok = p.prediccion.puntos > 0;
            predSection = `
                <div class="pred-area">
                    <span class="pred-label">Tu pronóstico:</span>
                    <strong style="font-family:'Bebas Neue',sans-serif;font-size:1.1rem;color:var(--text)">
                        ${p.prediccion.goles1} - ${p.prediccion.goles2}
                    </strong>
                    <span class="puntos-chip ${ok ? 'acierto' : 'fallo'}">
                        ${ok ? '✓' : '✗'} ${p.prediccion.puntos} pts
                    </span>
                </div>`;
        } else {
            predSection = `<div class="pred-area"><span class="pred-locked">No pronosticaste este partido</span></div>`;
        }
    } else if (p.bloqueado) {
        predSection = `<div class="pred-area"><span class="pred-locked">🔒 Pronósticos cerrados</span></div>`;
    } else {
        // Abierto: mostrar inputs — permite llenar aunque sea eliminatoria sin equipos definidos
        const v1 = p.prediccion?.goles1 ?? '';
        const v2 = p.prediccion?.goles2 ?? '';
        const yaGuardado = v1 !== '' && v2 !== '';

        predSection = `
            <div class="pred-area" data-partido-id="${p.id}">
                <span class="pred-label">Pronóstico</span>
                <input class="pred-input ${v1 !== '' ? 'has-value' : ''}" type="number"
                    min="0" max="20" placeholder="0" value="${v1}" data-team="1" inputmode="numeric">
                <span class="pred-dash">—</span>
                <input class="pred-input ${v2 !== '' ? 'has-value' : ''}" type="number"
                    min="0" max="20" placeholder="0" value="${v2}" data-team="2" inputmode="numeric">
                <button class="pred-save-btn" data-partido-id="${p.id}">
                    ${yaGuardado ? '✓ Editar' : 'Guardar'}
                </button>
            </div>`;

        if (yaGuardado) {
            predSection += `<div style="text-align:center;padding:4px 0 2px;font-size:.68rem;color:var(--text-muted)">
                <span class="puntos-chip pendiente">⏳ Pendiente resultado</span>
            </div>`;
        }
    }

    const estadioStr = p.estadio
        ? `<div style="font-size:.67rem;color:var(--text-dim);margin-top:1px">📍 ${p.estadio}</div>`
        : '';

    return `
        <div class="partido-card" data-id="${p.id}">
            <div class="partido-meta">
                <span class="fase-badge ${faseBadgeCls}">${fase}${numLabel}</span>
                <div style="text-align:right">
                    <div class="fecha">${fecha}</div>
                    ${estadioStr}
                </div>
            </div>
            <div class="partido-teams">
                <div class="team">
                    <div class="team-flag">${bandera1}</div>
                    <div class="team-name">${nombre1}</div>
                </div>
                <div class="vs-area">${vsArea}</div>
                <div class="team">
                    <div class="team-flag">${bandera2}</div>
                    <div class="team-name">${nombre2}</div>
                </div>
            </div>
            ${predSection}
        </div>`;
}

/* ══════════════════════════════════════════════
   LISTENERS pronóstico
══════════════════════════════════════════════ */
export function attachPredListeners(container) {
    // Marcar visualmente cuando tienen valor
    container.querySelectorAll('.pred-input').forEach(input => {
        input.addEventListener('input', () => {
            input.classList.toggle('has-value', input.value !== '');
        });
        // Navegación con Enter al siguiente input
        input.addEventListener('keydown', e => {
            if (e.key === 'Enter') {
                const area   = input.closest('.pred-area');
                const inputs = [...area.querySelectorAll('.pred-input')];
                const idx    = inputs.indexOf(input);
                if (idx < inputs.length - 1) inputs[idx + 1].focus();
                else area.querySelector('.pred-save-btn')?.click();
            }
        });
    });

    container.querySelectorAll('.pred-save-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const area   = btn.closest('.pred-area');
            const inputs = area.querySelectorAll('.pred-input');
            const g1 = inputs[0]?.value;
            const g2 = inputs[1]?.value;

            if (g1 === '' || g2 === '') {
                showToast('Ingresa ambos marcadores', 'error');
                inputs[g1 === '' ? 0 : 1].focus();
                return;
            }

            const originalText = btn.textContent;
            btn.disabled = true;
            btn.textContent = '...';

            try {
                await api.prediccion({
                    partido_id:  parseInt(btn.dataset.partidoId),
                    pred_goles1: parseInt(g1),
                    pred_goles2: parseInt(g2),
                });
                btn.textContent = '✓ Guardado';
                setTimeout(() => { btn.textContent = '✓ Editar'; btn.disabled = false; }, 1500);
                showToast('¡Pronóstico guardado! ⚽', 'success');

                // Actualizar puntos en header
                try {
                    const pd = await api.perfil();
                    if (pd.user) {
                        document.getElementById('header-puntos').textContent = pd.user.puntos;
                        STATE.user.puntos = pd.user.puntos;
                    }
                } catch {}

            } catch (e) {
                showToast(e.message, 'error');
                btn.disabled = false;
                btn.textContent = originalText;
            }
        });
    });
}
