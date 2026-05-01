<?php
// api/prediccion.php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

setCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json(['error' => 'Método no permitido'], 405);
}

$auth = requireAuth();
$body = json_decode(file_get_contents('php://input'), true);

$partido_id  = (int) ($body['partido_id']  ?? 0);
$pred_goles1 = isset($body['pred_goles1']) ? (int) $body['pred_goles1'] : null;
$pred_goles2 = isset($body['pred_goles2']) ? (int) $body['pred_goles2'] : null;

// Validaciones básicas
if (!$partido_id || $pred_goles1 === null || $pred_goles2 === null) {
    json(['error' => 'Datos incompletos.'], 422);
}
if ($pred_goles1 < 0 || $pred_goles2 < 0 || $pred_goles1 > 20 || $pred_goles2 > 20) {
    json(['error' => 'Marcador fuera de rango.'], 422);
}

$db = getDB();

// Verificar que el partido existe y no está bloqueado
$stmt = $db->prepare('SELECT id, bloqueado, goles1 FROM partidos WHERE id = ?');
$stmt->execute([$partido_id]);
$partido = $stmt->fetch();

if (!$partido) {
    json(['error' => 'Partido no encontrado.'], 404);
}
if ($partido['bloqueado']) {
    json(['error' => 'Este partido está bloqueado y no acepta pronósticos.'], 409);
}
if ($partido['goles1'] !== null) {
    json(['error' => 'Este partido ya tiene resultado oficial.'], 409);
}

// Upsert predicción
$stmt = $db->prepare(
    'INSERT INTO predicciones (usuario_id, partido_id, pred_goles1, pred_goles2)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       pred_goles1 = VALUES(pred_goles1),
       pred_goles2 = VALUES(pred_goles2)'
);
$stmt->execute([$auth['id'], $partido_id, $pred_goles1, $pred_goles2]);

json([
    'ok'  => true,
    'msg' => 'Pronóstico guardado.',
    'prediccion' => [
        'partido_id'  => $partido_id,
        'pred_goles1' => $pred_goles1,
        'pred_goles2' => $pred_goles2,
    ],
]);
