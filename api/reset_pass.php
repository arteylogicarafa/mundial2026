<?php
// reset_pass.php — BORRAR después de usarlo
// Subir a /api/, abrir en navegador, luego eliminar

require_once __DIR__ . '/db.php';

$email        = 'rafa@arteylogica.com';
$nueva_clave  = 'Admin2026!';   // ← cambia esto antes de subir

$hash = password_hash($nueva_clave, PASSWORD_BCRYPT, ['cost' => 12]);

$db   = getDB();
$stmt = $db->prepare('UPDATE usuarios SET password = ? WHERE email = ?');
$stmt->execute([$hash, $email]);

if ($stmt->rowCount()) {
    echo "✅ Contraseña actualizada para <b>$email</b><br>";
    echo "🔑 Nueva clave: <b>$nueva_clave</b><br>";
    echo "<br><strong style='color:red'>⚠️ BORRA ESTE ARCHIVO DEL SERVIDOR AHORA.</strong>";
} else {
    echo "❌ No se encontró el usuario $email";
}
