<?php
// Ad-Darain Web Push – reines PHP, keine Zusatzpakete (kein Composer nötig).
// VAPID (RFC 8292) + Payload-Verschlüsselung aes128gcm (RFC 8291).
// Erzeugt beim ersten Aufruf automatisch:
//   push-config.php  (VAPID-Schlüssel + Cron-Geheimnis)  -> NICHT löschen, NICHT weitergeben
//   push-subs.php    (Abonnements)                       -> NICHT löschen
//   push-sent.php    (bereits gesendete Zeiten, Dubletten-Schutz)
// Alle drei sind .php-Dateien mit Abbruch am Anfang: per Browser aufgerufen
// geben sie nichts aus, der Inhalt ist von außen nicht lesbar.

declare(strict_types=1);

function ad_push_dir(): string { return __DIR__; }

function ad_b64url_encode(string $bin): string {
    return rtrim(strtr(base64_encode($bin), '+/', '-_'), '=');
}
function ad_b64url_decode(string $s): string {
    $s = strtr($s, '-_', '+/');
    $pad = strlen($s) % 4;
    if ($pad) $s .= str_repeat('=', 4 - $pad);
    $out = base64_decode($s, true);
    return $out === false ? '' : $out;
}

// ---------- Konfiguration / VAPID-Schlüssel ----------
function ad_push_config(): array {
    $file = ad_push_dir() . '/push-config.php';
    if (is_file($file)) {
        $cfg = include $file;
        if (is_array($cfg) && !empty($cfg['vapid_public']) && !empty($cfg['vapid_private_pem'])) return $cfg;
    }
    // Neues EC-Schlüsselpaar (P-256) erzeugen
    $key = openssl_pkey_new(['private_key_type' => OPENSSL_KEYTYPE_EC, 'curve_name' => 'prime256v1']);
    if ($key === false) throw new RuntimeException('openssl EC key failed');
    openssl_pkey_export($key, $pem);
    $det = openssl_pkey_get_details($key);
    $x = str_pad($det['ec']['x'], 32, "\0", STR_PAD_LEFT);
    $y = str_pad($det['ec']['y'], 32, "\0", STR_PAD_LEFT);
    $cfg = [
        'vapid_public'      => ad_b64url_encode("\x04" . $x . $y),
        'vapid_private_pem' => $pem,
        'vapid_subject'     => 'mailto:kontakt@intrasaar.de',
        'cron_secret'       => bin2hex(random_bytes(24)),
        'created'           => gmdate('c'),
    ];
    $php = "<?php\n// Ad-Darain Push-Konfiguration – geheim, nicht löschen, nicht weitergeben.\nreturn "
        . var_export($cfg, true) . ";\n";
    if (file_put_contents($file, $php, LOCK_EX) === false) {
        throw new RuntimeException('push-config.php nicht schreibbar – Ordnerrechte prüfen (PHP braucht Schreibrecht im pwa-Ordner)');
    }
    @chmod($file, 0600);
    return $cfg;
}

// ---------- Speicher (Abonnements / gesendet) ----------
function ad_store_load(string $name): array {
    $file = ad_push_dir() . '/' . $name;
    if (!is_file($file)) return [];
    $raw = file_get_contents($file);
    if ($raw === false) return [];
    $pos = strpos($raw, "\n");
    if ($pos === false) return [];
    $data = json_decode(substr($raw, $pos + 1), true);
    return is_array($data) ? $data : [];
}
function ad_store_save(string $name, array $data): void {
    $file = ad_push_dir() . '/' . $name;
    $content = "<?php exit; ?>\n" . json_encode($data, JSON_UNESCAPED_UNICODE);
    $tmp = $file . '.tmp';
    file_put_contents($tmp, $content, LOCK_EX);
    rename($tmp, $file);
    @chmod($file, 0600);
}

// ---------- Web Push senden ----------
function ad_ec_public_pem(string $rawPoint): string {
    // SubjectPublicKeyInfo für EC P-256 + unkomprimierter Punkt (65 Byte)
    $der = hex2bin('3059301306072a8648ce3d020106082a8648ce3d030107034200') . $rawPoint;
    return "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END PUBLIC KEY-----\n";
}

function ad_vapid_jwt(array $cfg, string $endpoint): string {
    $parts = parse_url($endpoint);
    $aud = $parts['scheme'] . '://' . $parts['host'] . (isset($parts['port']) ? ':' . $parts['port'] : '');
    $head = ad_b64url_encode(json_encode(['typ' => 'JWT', 'alg' => 'ES256']));
    $body = ad_b64url_encode(json_encode([
        'aud' => $aud,
        'exp' => time() + 12 * 3600,
        'sub' => $cfg['vapid_subject'],
    ]));
    $input = $head . '.' . $body;
    $priv = openssl_pkey_get_private($cfg['vapid_private_pem']);
    openssl_sign($input, $derSig, $priv, OPENSSL_ALGO_SHA256);
    // DER-Signatur -> rohes r||s (je 32 Byte)
    $off = 2;
    if (ord($derSig[1]) & 0x80) $off += ord($derSig[1]) & 0x7f;
    $rLen = ord($derSig[$off + 1]);
    $r = substr($derSig, $off + 2, $rLen);
    $sOff = $off + 2 + $rLen;
    $sLen = ord($derSig[$sOff + 1]);
    $s = substr($derSig, $sOff + 2, $sLen);
    $raw = str_pad(ltrim($r, "\0"), 32, "\0", STR_PAD_LEFT)
         . str_pad(ltrim($s, "\0"), 32, "\0", STR_PAD_LEFT);
    return $input . '.' . ad_b64url_encode($raw);
}

function ad_push_encrypt(string $payload, string $uaPublic, string $authSecret): string {
    // Ephemeres Server-Schlüsselpaar
    $eph = openssl_pkey_new(['private_key_type' => OPENSSL_KEYTYPE_EC, 'curve_name' => 'prime256v1']);
    $det = openssl_pkey_get_details($eph);
    $asPublic = "\x04"
        . str_pad($det['ec']['x'], 32, "\0", STR_PAD_LEFT)
        . str_pad($det['ec']['y'], 32, "\0", STR_PAD_LEFT);
    $shared = openssl_pkey_derive(ad_ec_public_pem($uaPublic), $eph, 32);
    if ($shared === false) throw new RuntimeException('ECDH failed');
    $ikm = hash_hkdf('sha256', $shared, 32, "WebPush: info\x00" . $uaPublic . $asPublic, $authSecret);
    $salt = random_bytes(16);
    $cek   = hash_hkdf('sha256', $ikm, 16, "Content-Encoding: aes128gcm\x00", $salt);
    $nonce = hash_hkdf('sha256', $ikm, 12, "Content-Encoding: nonce\x00", $salt);
    $tag = '';
    $cipher = openssl_encrypt($payload . "\x02", 'aes-128-gcm', $cek, OPENSSL_RAW_DATA, $nonce, $tag, '', 16);
    if ($cipher === false) throw new RuntimeException('AES-GCM failed');
    return $salt . pack('N', 4096) . chr(65) . $asPublic . $cipher . $tag;
}

/** Sendet eine Push-Nachricht. Rückgabe: HTTP-Status des Push-Dienstes (0 = Netzfehler). */
function ad_push_send(array $cfg, array $sub, array $payload, int $ttl = 3600): int {
    $uaPublic = ad_b64url_decode($sub['keys']['p256dh'] ?? '');
    $auth     = ad_b64url_decode($sub['keys']['auth'] ?? '');
    if (strlen($uaPublic) !== 65 || strlen($auth) < 16) return 400;
    $body = ad_push_encrypt(json_encode($payload, JSON_UNESCAPED_UNICODE), $uaPublic, $auth);
    $jwt  = ad_vapid_jwt($cfg, $sub['endpoint']);
    $ch = curl_init($sub['endpoint']);
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => $body,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 20,
        CURLOPT_HTTPHEADER     => [
            'Authorization: vapid t=' . $jwt . ', k=' . $cfg['vapid_public'],
            'Content-Encoding: aes128gcm',
            'Content-Type: application/octet-stream',
            'Content-Length: ' . strlen($body),
            'TTL: ' . $ttl,
            'Urgency: high',
        ],
    ]);
    curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    return $status;
}

// ---------- Gebetszeiten (gleiche Berechnung wie in der App) ----------
function ad_methods(): array {
    return [
        'MWL'           => ['fajr' => 18,   'isha' => 17,   'adj' => ['DHUHR' => 1]],
        'MASJID_BILAL'  => ['fajr' => 18,   'isha' => 14],
        'EGYPTIAN'      => ['fajr' => 19.5, 'isha' => 17.5, 'adj' => ['DHUHR' => 1]],
        'KARACHI'       => ['fajr' => 18,   'isha' => 18,   'adj' => ['DHUHR' => 1]],
        'UMM_AL_QURA'   => ['fajr' => 18.5, 'ishaInterval' => 90],
        'DUBAI'         => ['fajr' => 18.2, 'isha' => 18.2, 'adj' => ['SHURUQ' => -3, 'DHUHR' => 3, 'ASR' => 3, 'MAGHRIB' => 3]],
        'KUWAIT'        => ['fajr' => 18,   'isha' => 17.5],
        'QATAR'         => ['fajr' => 18,   'ishaInterval' => 90],
        'SINGAPORE'     => ['fajr' => 20,   'isha' => 18,   'adj' => ['DHUHR' => 1]],
        'NORTH_AMERICA' => ['fajr' => 15,   'isha' => 15,   'adj' => ['DHUHR' => 1]],
        'MOON_SIGHTING' => ['fajr' => 18,   'isha' => 18,   'adj' => ['DHUHR' => 5, 'MAGHRIB' => 3]],
    ];
}

/** Gebetszeiten als Minuten ab Mitternacht (Ortszeit des Nutzers). */
function ad_prayer_minutes(DateTimeImmutable $localDate, float $lat, float $lon, array $settings): array {
    $methods = ad_methods();
    $m = $methods[$settings['method'] ?? 'MWL'] ?? $methods['MWL'];
    $tzOffsetHours = $localDate->getOffset() / 3600;
    $jd = $localDate->setTime(12, 0)->getTimestamp() / 86400 + 2440587.5;
    $T = ($jd - 2451545) / 36525;
    $L0 = fmod(280.46646 + $T * (36000.76983 + 0.0003032 * $T), 360);
    $M = 357.52911 + $T * (35999.05029 - 0.0001537 * $T);
    $e = 0.016708634 - $T * (0.000042037 + 0.0000001267 * $T);
    $rad = fn($x) => $x * M_PI / 180;
    $deg = fn($x) => $x * 180 / M_PI;
    $C = (1.914602 - $T * (0.004817 + 0.000014 * $T)) * sin($rad($M))
       + (0.019993 - 0.000101 * $T) * sin($rad(2 * $M))
       + 0.000289 * sin($rad(3 * $M));
    $omega = 125.04 - 1934.136 * $T;
    $lam = $L0 + $C - 0.00569 - 0.00478 * sin($rad($omega));
    $eps0 = 23 + (26 + (21.448 - $T * (46.815 + $T * (0.00059 - $T * 0.001813))) / 60) / 60;
    $eps = $eps0 + 0.00256 * cos($rad($omega));
    $decl = $deg(asin(sin($rad($eps)) * sin($rad($lam))));
    $y = pow(tan($rad($eps / 2)), 2);
    $eot = 4 * $deg($y * sin($rad(2 * $L0)) - 2 * $e * sin($rad($M))
        + 4 * $e * $y * sin($rad($M)) * cos($rad(2 * $L0))
        - 0.5 * $y * $y * sin($rad(4 * $L0)) - 1.25 * $e * $e * sin($rad(2 * $M)));
    $noon = 720 - 4 * $lon - $eot + $tzOffsetHours * 60;
    $hourAngle = function (float $angle) use ($lat, $decl, $rad, $deg): ?float {
        $c = (sin($rad($angle)) - sin($rad($lat)) * sin($rad($decl)))
           / (cos($rad($lat)) * cos($rad($decl)));
        return ($c < -1 || $c > 1) ? null : $deg(acos($c)) * 4;
    };
    $fajrA = $hourAngle(-$m['fajr']);
    $sunA  = $hourAngle(-0.833);
    $asrAlt = $deg(atan(1 / ((($settings['hanafi'] ?? false) ? 2 : 1) + tan($rad(abs($lat - $decl))))));
    $asrA = $hourAngle($asrAlt);
    if (isset($m['ishaInterval'])) {
        $isha = ($sunA === null) ? null : $noon + $sunA + $m['ishaInterval'];
    } else {
        $ia = $hourAngle(-$m['isha']);
        $isha = ($ia === null) ? null : $noon + $ia;
    }
    $base = [
        'FAJR'    => $fajrA === null ? null : $noon - $fajrA,
        'SHURUQ'  => $sunA === null ? null : $noon - $sunA,
        'DHUHR'   => $noon,
        'ASR'     => $asrA === null ? null : $noon + $asrA,
        'MAGHRIB' => $sunA === null ? null : $noon + $sunA,
        'ISHA'    => $isha,
    ];
    $out = [];
    foreach ($base as $k => $mins) {
        if ($mins === null) continue;
        $off = ($k === 'SHURUQ' ? 0 : (int) ($settings['offsets'][$k] ?? 0))
             + (int) ($m['adj'][$k] ?? 0);
        $out[$k] = $mins + $off;
    }
    return $out;
}

function ad_prayer_names(): array {
    return [
        'FAJR'    => ['de' => 'Fajr',    'ar' => 'الفجر'],
        'DHUHR'   => ['de' => 'Dhuhr',   'ar' => 'الظهر'],
        'ASR'     => ['de' => 'Asr',     'ar' => 'العصر'],
        'MAGHRIB' => ['de' => 'Maghrib', 'ar' => 'المغرب'],
        'ISHA'    => ['de' => 'Isha',    'ar' => 'العشاء'],
    ];
}
