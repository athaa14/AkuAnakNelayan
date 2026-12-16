<?php
declare(strict_types=1);

$uri = rawurldecode((string)(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/'));
$segments = explode('/', trim($uri, '/'));
if (preg_match('#(?:^|/)\.[^/]*(?:/|$)#', $uri) || in_array('..', $segments, true)
    || preg_match('#^/database(?:/|$)#i', $uri)) {
    http_response_code(404);
    exit;
}

$file = realpath(__DIR__ . DIRECTORY_SEPARATOR . ltrim(str_replace('/', DIRECTORY_SEPARATOR, $uri), DIRECTORY_SEPARATOR));
$root = realpath(__DIR__);
if ($file !== false && $root !== false && !str_starts_with($file, $root . DIRECTORY_SEPARATOR) && $file !== $root) {
    http_response_code(404);
    exit;
}

// Keep old bookmarks working after the auth pages moved out of pembeli/.
$legacyAuthPages = [
    '/pembeli/login.html' => '/login.html',
    '/pembeli/register.html' => '/register.html',
];
if (isset($legacyAuthPages[$uri])) {
    header('Location: ' . $legacyAuthPages[$uri], true, 301);
    exit;
}

if ($uri === '/' || $uri === '/index.php') {
    require __DIR__ . '/index.php';
    exit;
}

if ($file !== false && is_file($file)) {
    return false;
}

http_response_code(404);
