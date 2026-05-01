<?php
// api/partidos.php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

setCorsHeaders();
$auth = requireAuth();

$db = getDB();

// Parámetros opcionales de filtro
$fase  = $_GET['fase']  ?? null;
$grupo = $_GET['grupo'] ?? null;

$where  = [];
$params = [];

if ($fase) {
    $where[]  = 'p.fase = ?';
    $params[] = $fase;
}
if ($grupo) {
    $where[]  = 'p.grupo = ?';
    $params[] = strtoupper($grupo);
}

$whereSQL = $where ? 'WHERE ' . implode(' AND ', $where) : '';

$sql = "
    SELECT
        p.id,
        p.fase,
        p.grupo,
        p.num_partido,
        p.descripcion,
        p.estadio,
        p.fecha,
        p.goles1,
        p.goles2,
        p.bloqueado,
        e1.id      AS equipo1_id,
        e1.nombre  AS equipo1,
        e1.bandera AS bandera1,
        e2.id      AS equipo2_id,
        e2.nombre  AS equipo2,
        e2.bandera AS bandera2,
        pr.pred_goles1,
        pr.pred_goles2,
        pr.puntos_otorgados
    FROM partidos p
    LEFT JOIN equipos e1 ON e1.id = p.equipo1_id
    LEFT JOIN equipos e2 ON e2.id = p.equipo2_id
    LEFT JOIN predicciones pr ON pr.partido_id = p.id AND pr.usuario_id = ?
    $whereSQL
    ORDER BY p.fecha ASC
";

$stmt = $db->prepare($sql);
$stmt->execute(array_merge([$auth['id']], $params));
$rows = $stmt->fetchAll();

// Formatear fechas y castear tipos
$partidos = array_map(function ($r) {
    return [
        'id'          => (int) $r['id'],
        'fase'        => $r['fase'],
        'grupo'       => $r['grupo'],
        'num_partido' => $r['num_partido'] ? (int) $r['num_partido'] : null,
        'descripcion' => $r['descripcion'],
        'estadio'     => $r['estadio'],
        'fecha'       => $r['fecha'],
        'bloqueado'   => (bool) $r['bloqueado'],
        'equipo1'     => [
            'id'      => $r['equipo1_id'] ? (int) $r['equipo1_id'] : null,
            'nombre'  => $r['equipo1']  ?? 'Por definir',
            'bandera' => $r['bandera1'] ?? '⚽',
        ],
        'equipo2'     => [
            'id'      => $r['equipo2_id'] ? (int) $r['equipo2_id'] : null,
            'nombre'  => $r['equipo2']  ?? 'Por definir',
            'bandera' => $r['bandera2'] ?? '⚽',
        ],
        'resultado'   => $r['goles1'] !== null
                         ? ['goles1' => (int) $r['goles1'], 'goles2' => (int) $r['goles2']]
                         : null,
        'prediccion'  => $r['pred_goles1'] !== null
                         ? [
                             'goles1'  => (int) $r['pred_goles1'],
                             'goles2'  => (int) $r['pred_goles2'],
                             'puntos'  => (int) $r['puntos_otorgados'],
                           ]
                         : null,
    ];
}, $rows);

json(['partidos' => $partidos]);
