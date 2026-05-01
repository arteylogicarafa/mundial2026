<?php
// api/register.php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

setCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json(['error' => 'Método no permitido'], 405);
}

$body = json_decode(file_get_contents('php://input'), true);

// --- Validación ---
$nombre   = sanitize($body['nombre']   ?? '');
$telefono = sanitize($body['telefono'] ?? '');
$email    = filter_var(trim($body['email'] ?? ''), FILTER_SANITIZE_EMAIL);
$password = $body['password'] ?? '';

$errores = [];
if (strlen($nombre)   < 2)  $errores[] = 'El nombre debe tener al menos 2 caracteres.';
if (strlen($telefono) < 7)  $errores[] = 'Teléfono inválido.';
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errores[] = 'Email inválido.';
if (strlen($password) < 6)  $errores[] = 'La contraseña debe tener al menos 6 caracteres.';

if (!empty($errores)) {
    json(['error' => $errores], 422);
}

// --- Registrar ---
$db   = getDB();
$stmt = $db->prepare('SELECT id FROM usuarios WHERE email = ?');
$stmt->execute([$email]);
if ($stmt->fetch()) {
    json(['error' => 'El email ya está registrado.'], 409);
}

$hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
$stmt = $db->prepare(
    'INSERT INTO usuarios (nombre, telefono, email, password) VALUES (?, ?, ?, ?)'
);
$stmt->execute([$nombre, $telefono, $email, $hash]);
$userId = (int) $db->lastInsertId();

// Auto-login tras registro
startSecureSession();
$_SESSION['usuario_id']     = $userId;
$_SESSION['usuario_nombre'] = $nombre;
$_SESSION['es_admin']       = false;

json([
    'ok'     => true,
    'msg'    => 'Registro exitoso.',
    'user'   => ['id' => $userId, 'nombre' => $nombre, 'email' => $email, 'puntos' => 0],
]);
