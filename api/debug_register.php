<?php
// api/debug_register.php
// IMPORTANTE: Borrar este archivo después de diagnosticar

header('Content-Type: application/json; charset=UTF-8');
error_reporting(E_ALL);
ini_set('display_errors', 0); // no mostrar en pantalla, capturar
ini_set('log_errors', 1);

$resultado = [
    'php_version'  => PHP_VERSION,
    'metodo'       => $_SERVER['REQUEST_METHOD'],
    'content_type' => $_SERVER['CONTENT_TYPE'] ?? 'no enviado',
    'errores'      => [],
    'pasos'        => [],
];

// ── PASO 1: Leer body ────────────────────────────────────────
$raw  = file_get_contents('php://input');
$body = json_decode($raw, true);

$resultado['pasos'][] = 'body_raw_length: ' . strlen($raw);
$resultado['pasos'][] = 'json_decode_ok: ' . ($body !== null ? 'SÍ' : 'NO — json_last_error: ' . json_last_error_msg());
$resultado['body_recibido'] = $body;

// ── PASO 2: db.php existe ────────────────────────────────────
$dbPath = __DIR__ . '/db.php';
if (!file_exists($dbPath)) {
    $resultado['errores'][] = 'db.php NO encontrado en: ' . $dbPath;
    echo json_encode($resultado, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}
$resultado['pasos'][] = 'db.php encontrado: SÍ';

// ── PASO 3: helpers.php existe ───────────────────────────────
$helpersPath = __DIR__ . '/helpers.php';
if (!file_exists($helpersPath)) {
    $resultado['errores'][] = 'helpers.php NO encontrado en: ' . $helpersPath;
    echo json_encode($resultado, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}
$resultado['pasos'][] = 'helpers.php encontrado: SÍ';

// ── PASO 4: Conexión BD ──────────────────────────────────────
try {
    require_once $dbPath;
    $db = getDB();
    $resultado['pasos'][] = 'Conexión BD: OK';

    // Verificar que la tabla existe
    $stmt = $db->query("SHOW TABLES LIKE 'usuarios'");
    $existe = $stmt->fetch();
    $resultado['pasos'][] = 'Tabla usuarios: ' . ($existe ? 'EXISTE' : 'NO EXISTE — ejecuta database.sql');

    if ($existe) {
        // Verificar columnas
        $cols = $db->query("DESCRIBE usuarios")->fetchAll(PDO::FETCH_COLUMN);
        $resultado['columnas_usuarios'] = $cols;
    }

} catch (Throwable $e) {
    $resultado['errores'][] = 'Error BD: ' . $e->getMessage();
}

// ── PASO 5: Simular registro con datos de prueba ─────────────
if (empty($resultado['errores']) && $body) {
    try {
        require_once $helpersPath;

        $nombre   = sanitize($body['nombre']   ?? '');
        $telefono = sanitize($body['telefono'] ?? '');
        $email    = filter_var(trim($body['email'] ?? ''), FILTER_SANITIZE_EMAIL);
        $password = $body['password'] ?? '';

        $validacion = [];
        if (strlen($nombre)   < 2) $validacion[] = 'nombre muy corto';
        if (strlen($telefono) < 7) $validacion[] = 'teléfono inválido';
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $validacion[] = 'email inválido';
        if (strlen($password) < 6) $validacion[] = 'contraseña muy corta';

        $resultado['pasos'][]      = 'Validación campos: ' . (empty($validacion) ? 'OK' : implode(', ', $validacion));
        $resultado['validacion']   = $validacion;
        $resultado['datos_parsed'] = [
            'nombre'   => $nombre,
            'telefono' => $telefono,
            'email'    => $email,
            'pass_len' => strlen($password),
        ];

    } catch (Throwable $e) {
        $resultado['errores'][] = 'Error helpers: ' . $e->getMessage();
    }
}

// ── Resultado final ──────────────────────────────────────────
$resultado['diagnostico'] = empty($resultado['errores']) ? '✅ Todo parece OK' : '❌ Hay errores';

echo json_encode($resultado, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
