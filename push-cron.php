<?php
// Ad-Darain Push-Versand zur Gebetszeit.
// Muss jede Minute laufen (Cronjob auf dem Server), siehe PUSH-ANLEITUNG.md:
//   * * * * * php /pfad/zu/LearnQuran/pwa/push-cron.php
// Alternativ per Web-Cron: push-cron.php?key=GEHEIMNIS (steht in push-config.php)

declare(strict_types=1);
require __DIR__ . '/push-lib.php';

$cfg = ad_push_config();
$isCli = PHP_SAPI === 'cli';
if (!$isCli) {
    header('Content-Type: text/plain; charset=utf-8');
    if (!hash_equals($cfg['cron_secret'], (string) ($_GET['key'] ?? ''))) {
        http_response_code(403);
        exit("forbidden\n");
    }
}

$subs = ad_store_load('push-subs.php');
$sent = ad_store_load('push-sent.php');
$names = ad_prayer_names();
$now = time();
$changed = false;
$sentCount = 0;

// Alte Einträge aufräumen (älter als 3 Tage)
foreach ($sent as $k => $ts) {
    if ($now - (int) $ts > 3 * 86400 && !str_starts_with($k, 'test|')) unset($sent[$k]);
}

foreach ($subs as $id => $sub) {
    $s = $sub['settings'] ?? null;
    if (!is_array($s)) continue;
    try {
        $tz = new DateTimeZone($s['tz'] ?? 'Europe/Berlin');
    } catch (Throwable $e) {
        $tz = new DateTimeZone('Europe/Berlin');
    }
    $local = (new DateTimeImmutable('@' . $now))->setTimezone($tz);
    $minutes = ad_prayer_minutes($local, (float) $s['lat'], (float) $s['lon'], $s);
    $midnight = $local->setTime(0, 0)->getTimestamp();

    foreach ($names as $prayer => $label) {
        if (!isset($minutes[$prayer])) continue;
        if (isset($s['perPrayer'][$prayer]) && !$s['perPrayer'][$prayer]) continue;
        $due = $midnight + (int) round($minutes[$prayer] * 60);
        $pre = max(0, min(60, (int) ($s['preAlarmMinutes'] ?? 0)));
        // Ereignisse: Voralarm (falls eingestellt) und Gebetszeit selbst
        $events = $pre > 0 ? [[$due - $pre * 60, 'PRE'], [$due, '']] : [[$due, '']];
        foreach ($events as [$eventDue, $suffix]) {
        // Fenster: 30 s vor bis 150 s nach der Zeit (Cron-Takt 1 Minute)
        if ($now < $eventDue - 30 || $now > $eventDue + 150) continue;
        $key = $id . '|' . $local->format('Y-m-d') . '|' . $prayer . $suffix;
        if (isset($sent[$key])) continue;
        $lang = in_array($s['lang'] ?? 'de', ['de', 'ar', 'en'], true) ? $s['lang'] : 'de';
        $timeStr = $local->setTimestamp($due)->format('H:i');
        $body = $suffix === 'PRE'
            ? ($lang === 'ar'
                ? $label['ar'] . ' بعد ' . $pre . ' دقيقة (' . $timeStr . '، وقت محسوب).'
                : ($lang === 'en'
                    ? $label['de'] . ' in ' . $pre . ' minutes (' . $timeStr . ', calculated time).'
                    : $label['de'] . ' in ' . $pre . ' Minuten (' . $timeStr . ', berechnete Zeit).'))
            : ($lang === 'ar'
                ? 'حان وقت صلاة ' . $label['ar'] . ' (' . $timeStr . '). اضغط لتشغيل الأذان.'
                : ($lang === 'en'
                    ? 'Time for ' . $label['de'] . ' (' . $timeStr . '). Tap to play the Adhan.'
                    : 'Zeit für ' . $label['de'] . ' (' . $timeStr . '). Antippen spielt den Adhan.'));
        $status = ad_push_send($cfg, $sub, [
            'title' => 'Ad-Darain الدارين',
            'body' => $body,
            'prayer' => $prayer . $suffix,
            'url' => './index.php?adhan=' . $prayer,
        ], 1800);
        $sent[$key] = $now;
        $changed = true;
        if ($status >= 200 && $status < 300) $sentCount++;
        if ($status === 404 || $status === 410) {
            unset($subs[$id]); // Abonnement abgelaufen -> entfernen
            break 2;
        }
        }
    }
}

ad_store_save('push-sent.php', $sent);
if ($changed) ad_store_save('push-subs.php', $subs);
echo 'ok subs=' . count($subs) . ' sent=' . $sentCount . "\n";
