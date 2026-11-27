<?php
declare(strict_types=1);

function token_uret(): string { return bin2hex(random_bytes(32)); }
function token_karma(string $t): string { return hash('sha256', $t); }

function bearer_token(): ?string
{
    $h = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (!$h && function_exists('getallheaders')) {
        foreach (getallheaders() as $k => $v) if (strcasecmp($k, 'Authorization') === 0) $h = $v;
    }
    if (preg_match('/^Bearer\s+([A-Za-z0-9]{16,128})$/', (string)$h, $m)) return $m[1];
    return null;
}

/** Geçerli oyuncu satırı ya da null. */
function oyuncu_bul_token(): ?array
{
    $t = bearer_token();
    if ($t === null) return null;
    $st = db()->prepare('SELECT * FROM oyuncular WHERE token_karma = ?');
    $st->execute([token_karma($t)]);
    $o = $st->fetch();
    return $o ?: null;
}

function istemci_ip(): string { return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'; }

/**
 * Sabit pencere istek sınırı. true = izin var.
 * @param int $sure pencere uzunluğu sn
 */
function istek_siniri(string $anahtar, int $limit, int $sure): bool
{
    $pdo = db();
    $pencere = intdiv(time(), $sure);
    $pdo->prepare('INSERT INTO istekler (anahtar, pencere, sayi) VALUES (?, ?, 1)
                   ON CONFLICT(anahtar, pencere) DO UPDATE SET sayi = sayi + 1')->execute([$anahtar, $pencere]);
    $st = $pdo->prepare('SELECT sayi FROM istekler WHERE anahtar = ? AND pencere = ?');
    $st->execute([$anahtar, $pencere]);
    $sayi = (int)$st->fetchColumn();
    if (random_int(1, 200) === 1) { // ara sıra eski pencereleri temizle (en uzun pencere 1 saat)
        $pdo->prepare('DELETE FROM istekler WHERE pencere < ? AND anahtar NOT LIKE \'kayit:%\'')->execute([intdiv(time(), 60) - 5]);
        $pdo->prepare('DELETE FROM istekler WHERE anahtar LIKE \'kayit:%\' AND pencere < ?')->execute([intdiv(time(), 3600) - 2]);
    }
    return $sayi <= $limit;
}
