<?php
// api/tabla.php — Tabla de posiciones por grupo basada en predicciones del usuario
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

setCorsHeaders();
$auth = requireAuth();

$db = getDB();

// Traer todos los partidos de grupos con predicciones del usuario
$sql = "
    SELECT
        p.id,
        p.grupo,
        p.goles1       AS real_g1,
        p.goles2       AS real_g2,
        e1.id          AS e1_id,
        e1.nombre      AS e1_nombre,
        e1.bandera     AS e1_bandera,
        e2.id          AS e2_id,
        e2.nombre      AS e2_nombre,
        e2.bandera     AS e2_bandera,
        pr.pred_goles1 AS pred_g1,
        pr.pred_goles2 AS pred_g2
    FROM partidos p
    JOIN equipos e1 ON e1.id = p.equipo1_id
    JOIN equipos e2 ON e2.id = p.equipo2_id
    LEFT JOIN predicciones pr ON pr.partido_id = p.id AND pr.usuario_id = ?
    WHERE p.fase = 'grupos'
    ORDER BY p.grupo, p.fecha
";

$stmt = $db->prepare($sql);
$stmt->execute([$auth['id']]);
$partidos = $stmt->fetchAll();

// Construir tabla de posiciones por grupo
// Usa resultado real si existe, predicción del usuario si no
$grupos = [];

foreach ($partidos as $p) {
    $g = $p['grupo'];

    // Inicializar equipos si no existen
    foreach ([1, 2] as $n) {
        $eid  = $p["e{$n}_id"];
        $enombre = $p["e{$n}_nombre"];
        $ebandera = $p["e{$n}_bandera"];
        if (!isset($grupos[$g][$eid])) {
            $grupos[$g][$eid] = [
                'id'      => (int) $eid,
                'nombre'  => $enombre,
                'bandera' => $ebandera,
                'pj' => 0, 'pg' => 0, 'pe' => 0, 'pp' => 0,
                'gf' => 0, 'gc' => 0, 'dg' => 0, 'pts' => 0,
                'fuente' => 'sin_datos', // 'real' o 'prediccion'
            ];
        }
    }

    // Determinar qué marcador usar
    $g1 = $p['real_g1'];
    $g2 = $p['real_g2'];
    $fuente = 'real';

    if ($g1 === null) {
        // No hay resultado real, usar predicción del usuario
        if ($p['pred_g1'] === null) continue; // sin datos, saltar
        $g1 = (int) $p['pred_g1'];
        $g2 = (int) $p['pred_g2'];
        $fuente = 'prediccion';
    } else {
        $g1 = (int) $g1;
        $g2 = (int) $g2;
    }

    $e1 = $p['e1_id'];
    $e2 = $p['e2_id'];

    // Actualizar fuente (si algún partido es real, marcar como mixto)
    if ($grupos[$g][$e1]['fuente'] === 'sin_datos') $grupos[$g][$e1]['fuente'] = $fuente;
    if ($grupos[$g][$e2]['fuente'] === 'sin_datos') $grupos[$g][$e2]['fuente'] = $fuente;

    // Equipo 1
    $grupos[$g][$e1]['pj']++;
    $grupos[$g][$e1]['gf'] += $g1;
    $grupos[$g][$e1]['gc'] += $g2;

    // Equipo 2
    $grupos[$g][$e2]['pj']++;
    $grupos[$g][$e2]['gf'] += $g2;
    $grupos[$g][$e2]['gc'] += $g1;

    if ($g1 > $g2) {
        // Gana equipo 1
        $grupos[$g][$e1]['pg']++;  $grupos[$g][$e1]['pts'] += 3;
        $grupos[$g][$e2]['pp']++;
    } elseif ($g1 < $g2) {
        // Gana equipo 2
        $grupos[$g][$e2]['pg']++;  $grupos[$g][$e2]['pts'] += 3;
        $grupos[$g][$e1]['pp']++;
    } else {
        // Empate
        $grupos[$g][$e1]['pe']++;  $grupos[$g][$e1]['pts']++;
        $grupos[$g][$e2]['pe']++;  $grupos[$g][$e2]['pts']++;
    }
}

// Calcular diferencia de goles y ordenar cada grupo
$resultado = [];
foreach ($grupos as $nombreGrupo => $equipos) {
    $lista = array_values($equipos);
    foreach ($lista as &$eq) {
        $eq['dg'] = $eq['gf'] - $eq['gc'];
    }
    unset($eq);

    // Ordenar: puntos DESC, dif goles DESC, goles favor DESC
    usort($lista, fn($a, $b) =>
        $b['pts'] <=> $a['pts'] ?:
        $b['dg']  <=> $a['dg']  ?:
        $b['gf']  <=> $a['gf']
    );

    // Añadir posición
    foreach ($lista as $i => &$eq) {
        $eq['pos'] = $i + 1;
    }
    unset($eq);

    $resultado[] = [
        'grupo'   => $nombreGrupo,
        'equipos' => $lista,
    ];
}

// Ordenar grupos A-L
usort($resultado, fn($a, $b) => strcmp($a['grupo'], $b['grupo']));

json(['tablas' => $resultado]);
