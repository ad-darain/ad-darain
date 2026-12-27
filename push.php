<?php
// Ad-Darain Push-Endpunkt: VAPID-Schlüssel holen, abonnieren, abmelden, Test.
// Aufruf aus der PWA (app.js). Keine Anmeldung nötig – das Abonnement selbst
// (geheimer Endpoint des Push-Dienstes) ist der Schlüssel.

declare(strict_types=1);
require __DIR__ . '/push-lib.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function ad_reply(array $data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    $cfg = ad_push_config();
} catch (Throwable $e) {
    ad_reply(['ok' => false, 'error' => 'server-not-writable'], 500);
}

$action = $_GET['action'] ?? '';
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'vapid') {
    ad_reply(['ok' => true, 'publicKey' => $cfg['vapid_public']]);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    ad_reply(['ok' => false, 'error' => 'method'], 405);
}

$input = json_decode(file_get_contents('php://input') ?: '', true);
if (!is_array($input)) ad_reply(['ok' => false, 'error' => 'bad-json'], 400);
$action = $input['action'] ?? $action;

function ad_sanitize_settings($s): ?array {
    if (!is_array($s)) return null;
    $lat = isset($s['lat']) ? (float) $s['lat'] : null;
    $lon = isset($s['lon']) ? (float) $s['lon'] : null;
    if ($lat === null || $lon === null || $lat < -90 || $lat > 90 || $lon < -180 || $lon > 180) return null;
    $methods = ad_methods();
    $method = (isset($s['method']) && isset($methods[$s['method']])) ? $s['method'] : 'MWL';
    $tz = $s['tz'] ?? 'Europe/Berlin';
    if (!in_array($tz, timezone_identifiers_list(), true)) $tz = 'Europe/Berlin';
    $offsets = [];
    foreach (['FAJR', 'DHUHR', 'ASR', 'MAGHRIB', 'ISHA'] as $k) {
        $offsets[$k] = max(-30, min(30, (int) ($s['offsets'][$k] ?? 0)));
    }
    $per = [];
    foreach (['FAJR', 'DHUHR', 'ASR', 'MAGHRIB', 'ISHA'] as $k) {
        $per[$k] = !isset($s['perPrayer'][$k]) || (bool) $s['perPrayer'][$k];
    }
    return [
        // Standort nur gerundet speichern (~100 m) – reicht für Gebetszeiten
        'lat' => round($lat, 3),
        'lon' => round($lon, 3),
        'method' => $method,
        'hanafi' => !empty($s['hanafi']),
        'offsets' => $offsets,
        'perPrayer' => $per,
        'lang' => (($s['lang'] ?? 'de') === 'ar') ? 'ar' : 'de',
        'sound' => in_array(($s['sound'] ?? 'ADHAN'), ['ADHAN','ADAM','MAKKAH','MADINAH','BEEP'], true) ? $s['sound'] : 'ADHAN',
        'tz' => $tz,
    ];
}

$subs = ad_store_load('push-subs.php');

if ($action === 'subscribe') {
    $sub = $input['subscription'] ?? null;
    $settings = ad_sanitize_settings($input['settings'] ?? null);
    if (!is_array($sub) || $settings === null) ad_reply(['ok' => false, 'error' => 'bad-data'], 400);
    $endpoint = $sub['endpoint'] ?? '';
    $p256dh = $sub['keys']['p256dh'] ?? '';
    $auth = $sub['keys']['auth'] ?? '';
    if (!is_string($endpoint) || !str_starts_with($endpoint, 'https://') || strlen($endpoint) > 2000
        || strlen(ad_b64url_decode((string) $p256dh)) !== 65
        || strlen(ad_b64url_decode((string) $auth)) < 16) {
        ad_reply(['ok' => false, 'error' => 'bad-subscription'], 400);
    }
    $id = hash('sha256', $endpoint);
    if (!isset($subs[$id]) && count($subs) >= 5000) ad_reply(['ok' => false, 'error' => 'full'], 503);
    $subs[$id] = [
        'endpoint' => $endpoint,
        'keys' => ['p256dh' => $p256dh, 'auth' => $auth],
        'settings' => $settings,
        'updated' => gmdate('c'),
    ];
    ad_store_save('push-subs.php', $subs);
    ad_reply(['ok' => true]);
}

if ($action === 'unsubscribe') {
    $endpoint = $input['endpoint'] ?? '';
    if (is_string($endpoint)) {
        unset($subs[hash('sha256', $endpoint)]);
        ad_store_save('push-subs.php', $subs);
    }
    ad_reply(['ok' => true]);
}

if ($action === 'test') {
    $endpoint = $input['endpoint'] ?? '';
    $id = is_string($endpoint) ? hash('sha256', $endpoint) : '';
    if (!isset($subs[$id])) ad_reply(['ok' => false, 'error' => 'not-subscribed'], 404);
    // Höchstens 1 Test pro Minute und Gerät
    $sent = ad_store_load('push-sent.php');
    $key = 'test|' . $id;
    if (isset($sent[$key]) && time() - (int) $sent[$key] < 60) {
        ad_reply(['ok' => false, 'error' => 'too-fast'], 429);
    }
    $lang = $subs[$id]['settings']['lang'] ?? 'de';
    $status = ad_push_send($cfg, $subs[$id], [
        'title' => 'Ad-Darain الدارين',
        'body' => $lang === 'ar'
            ? 'إشعار تجريبي يعمل. اضغط لفتح التطبيق وتشغيل الأذان.'
            : 'Test-Benachrichtigung funktioniert. Antippen öffnet die App und spielt den Adhan.',
        'prayer' => 'TEST',
        'url' => './index.php?adhan=TEST',
    ], 300);
    $sent[$key] = time();
    ad_store_save('push-sent.php', $sent);
    if ($status === 404 || $status === 410) {
        unset($subs[$id]);
        ad_store_save('push-subs.php', $subs);
    }
    ad_reply(['ok' => $status >= 200 && $status < 300, 'status' => $status]);
}

ad_reply(['ok' => false, 'error' => 'unknown-action'], 400);
