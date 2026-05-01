<?php
// api/helpers.php

/**
 * Configura headers CORS + JSON para todas las respuestas API
 */
function setCorsHeaders(): void {
    $allowed = ['http://localhost', 'https://tudominio.com']; // ajusta en producción
    $origin  = $_SERVER['HTTP_ORIGIN'] ?? '';

    if (in_array($origin, $allowed, true)) {
        header("Access-Control-Allow-Origin: $origin");
    }

    header('Content-Type: application/json; charset=UTF-8');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
    header('Access-Control-Allow-Credentials: true');

    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

/** Envía una respuesta JSON y termina la ejecución */
function json(array $data, int $code = 200): never {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/** Inicia sesión segura */
function startSecureSession(): void {
    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params([
            'lifetime' => 86400,
            'path'     => '/',
            'secure'   => false,   // cambiar a true en producción HTTPS
            'httponly' => true,
            'samesite' => 'Strict',
        ]);
        session_start();
    }
}

/** Retorna el usuario autenticado o aborta con 401 */
function requireAuth(): array {
    startSecureSession();
    if (empty($_SESSION['usuario_id'])) {
        json(['error' => 'No autenticado'], 401);
    }
    return [
        'id'     => $_SESSION['usuario_id'],
        'nombre' => $_SESSION['usuario_nombre'],
        'admin'  => $_SESSION['es_admin'] ?? false,
    ];
}

/** Requiere rol admin */
function requireAdmin(): array {
    $user = requireAuth();
    if (!$user['admin']) {
        json(['error' => 'Acceso denegado'], 403);
    }
    return $user;
}

/** Sanitiza string de entrada */
function sanitize(string $value): string {
    return trim(strip_tags($value));
}

/**
 * Calcula puntos por pronóstico exacto según fase.
 *
 * @param int    $g1Real   Goles reales equipo 1
 * @param int    $g2Real   Goles reales equipo 2
 * @param int    $g1Pred   Pronóstico goles equipo 1
 * @param int    $g2Pred   Pronóstico goles equipo 2
 * @param string $fase     'grupos','16avos','8avos','cuartos','semifinal','tercer_puesto','final'
 * @return int  Puntos obtenidos
 */
function calcularPuntos(int $g1Real, int $g2Real, int $g1Pred, int $g2Pred, string $fase): int {
    if ($g1Real !== $g1Pred || $g2Real !== $g2Pred) {
        return 0; // solo marcador exacto suma puntos
    }

    $tabla = [
        'grupos'        => 1,
        '16avos'        => 2,
        '8avos'         => 3,
        'cuartos'       => 4,
        'semifinal'     => 5,
        'tercer_puesto' => 5,
        'final'         => 10,
    ];

    return $tabla[$fase] ?? 0;
}
