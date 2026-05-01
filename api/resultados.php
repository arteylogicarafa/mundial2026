<?php
// api/resultados.php  — solo admin
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

setCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json(['error' => 'Método no permitido'], 405);
}

requireAdmin();

$body     = json_decode(file_get_contents('php://input'), true);
$partido_id = (int) ($body['partido_id'] ?? 0);
$goles1     = isset($body['goles1']) ? (int) $body['goles1'] : null;
$goles2     = isset($body['goles2']) ? (int) $body['goles2'] : null;

if (!$partido_id || $goles1 === null || $goles2 === null) {
    json(['error' => 'Datos incompletos.'], 422);
}
if ($goles1 < 0 || $goles2 < 0) {
    json(['error' => 'Goles no pueden ser negativos.'], 422);
}

$db = getDB();

// Obtener fase del partido
$stmt = $db->prepare('SELECT fase FROM partidos WHERE id = ?');
$stmt->execute([$partido_id]);
$partido = $stmt->fetch();
if (!$partido) {
    json(['error' => 'Partido no encontrado.'], 404);
}

$fase = $partido['fase'];

// Actualizar resultado y bloquear partido
$stmt = $db->prepare(
    'UPDATE partidos SET goles1 = ?, goles2 = ?, bloqueado = 1 WHERE id = ?'
);
$stmt->execute([$goles1, $goles2, $partido_id]);

// Obtener todas las predicciones del partido
$stmt = $db->prepare(
    'SELECT id, usuario_id, pred_goles1, pred_goles2
     FROM predicciones
     WHERE partido_id = ?'
);
$stmt->execute([$partido_id]);
$predicciones = $stmt->fetchAll();

$actualizados = 0;
$total_puntos = 0;

foreach ($predicciones as $p) {
    $puntos = calcularPuntos($goles1, $goles2, (int) $p['pred_goles1'], (int) $p['pred_goles2'], $fase);

    // Actualizar puntos en predicción
    $stmt = $db->prepare(
        'UPDATE predicciones SET puntos_otorgados = ? WHERE id = ?'
    );
    $stmt->execute([$puntos, $p['id']]);

    if ($puntos > 0) {
        // Sumar puntos al usuario
        $stmt = $db->prepare(
            'UPDATE usuarios SET puntos = puntos + ? WHERE id = ?'
        );
        $stmt->execute([$puntos, $p['usuario_id']]);
        $actualizados++;
        $total_puntos += $puntos;
    }
}

json([
    'ok'           => true,
    'msg'          => "Resultado registrado. $actualizados usuario(s) obtuvieron puntos.",
    'partido_id'   => $partido_id,
    'resultado'    => ['goles1' => $goles1, 'goles2' => $goles2],
    'aciertos'     => $actualizados,
    'puntos_total' => $total_puntos,
]);
