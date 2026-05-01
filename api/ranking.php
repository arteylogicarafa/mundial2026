<?php
// api/ranking.php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

setCorsHeaders();
requireAuth();

$db   = getDB();
$stmt = $db->query(
    'SELECT nombre, puntos,
            (SELECT COUNT(*) FROM predicciones WHERE usuario_id = u.id AND puntos_otorgados > 0) AS aciertos,
            (SELECT COUNT(*) FROM predicciones WHERE usuario_id = u.id) AS total_pronosticos
     FROM usuarios u
     ORDER BY puntos DESC, aciertos DESC
     LIMIT 100'
);

$ranking = [];
$pos     = 1;
foreach ($stmt->fetchAll() as $row) {
    $ranking[] = [
        'posicion'           => $pos++,
        'nombre'             => $row['nombre'],
        'puntos'             => (int) $row['puntos'],
        'aciertos'           => (int) $row['aciertos'],
        'total_pronosticos'  => (int) $row['total_pronosticos'],
    ];
}

json(['ranking' => $ranking]);
