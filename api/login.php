<?php
// api/login.php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

setCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json(['error' => 'Método no permitido'], 405);
}

$body    = json_decode(file_get_contents('php://input'), true);
$email   = filter_var(trim($body['email'] ?? ''), FILTER_SANITIZE_EMAIL);
$password= $body['password'] ?? '';

if (!$email || !$password) {
    json(['error' => 'Email y contraseña son requeridos.'], 422);
}

$db   = getDB();
$stmt = $db->prepare('SELECT id, nombre, password, puntos, es_admin FROM usuarios WHERE email = ?');
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password'])) {
    json(['error' => 'Credenciales incorrectas.'], 401);
}

startSecureSession();
session_regenerate_id(true); // prevenir session fixation

$_SESSION['usuario_id']     = (int) $user['id'];
$_SESSION['usuario_nombre'] = $user['nombre'];
$_SESSION['es_admin']       = (bool) $user['es_admin'];

json([
    'ok'   => true,
    'user' => [
        'id'     => (int)  $user['id'],
        'nombre' => $user['nombre'],
        'puntos' => (int)  $user['puntos'],
        'admin'  => (bool) $user['es_admin'],
    ],
]);
