<?php
// api/perfil.php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

setCorsHeaders();
$auth = requireAuth();

$db   = getDB();
$stmt = $db->prepare(
    'SELECT id, nombre, telefono, email, puntos, created_at
     FROM usuarios WHERE id = ?'
);
$stmt->execute([$auth['id']]);
$user = $stmt->fetch();

if (!$user) {
    json(['error' => 'Usuario no encontrado.'], 404);
}

// Posición en el ranking
$stmt = $db->prepare(
    'SELECT COUNT(*) + 1 AS posicion FROM usuarios WHERE puntos > ?'
);
$stmt->execute([(int) $user['puntos']]);
$pos = $stmt->fetchColumn();

// Stats predicciones
$stmt = $db->prepare(
    'SELECT
       COUNT(*) AS total,
       SUM(CASE WHEN puntos_otorgados > 0 THEN 1 ELSE 0 END) AS aciertos
     FROM predicciones WHERE usuario_id = ?'
);
$stmt->execute([$auth['id']]);
$stats = $stmt->fetch();

json([
    'user' => [
        'id'         => (int)  $user['id'],
        'nombre'     => $user['nombre'],
        'email'      => $user['email'],
        'telefono'   => $user['telefono'],
        'puntos'     => (int)  $user['puntos'],
        'posicion'   => (int)  $pos,
        'aciertos'   => (int)  ($stats['aciertos'] ?? 0),
        'total_pred' => (int)  ($stats['total']    ?? 0),
        'miembro_desde' => $user['created_at'],
    ],
]);
