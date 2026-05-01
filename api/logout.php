<?php
// api/logout.php
require_once __DIR__ . '/helpers.php';
setCorsHeaders();
startSecureSession();
session_destroy();
json(['ok' => true]);
