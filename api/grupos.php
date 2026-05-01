<?php
// api/grupos.php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

setCorsHeaders();
requireAuth();

$db = getDB();

$stmt = $db->query(
    'SELECT g.id AS grupo_id, g.nombre AS grupo,
            e.id, e.nombre, e.bandera
     FROM grupos g
     JOIN equipos e ON e.grupo_id = g.id
     ORDER BY g.nombre, e.nombre'
);

$rows   = $stmt->fetchAll();
$grupos = [];

foreach ($rows as $row) {
    $key = $row['grupo'];
    if (!isset($grupos[$key])) {
        $grupos[$key] = [
            'id'      => $row['grupo_id'],
            'nombre'  => $key,
            'equipos' => [],
        ];
    }
    $grupos[$key]['equipos'][] = [
        'id'      => (int) $row['id'],
        'nombre'  => $row['nombre'],
        'bandera' => $row['bandera'],
    ];
}

json(['grupos' => array_values($grupos)]);
