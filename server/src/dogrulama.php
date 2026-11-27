<?php
declare(strict_types=1);
require_once __DIR__ . '/kufur.php';

/** @return string|null hata kodu ('ad-gecersiz'|'kufur') ya da null (geçerli) */
function ad_denetle(mixed $ad): ?string
{
    if (!is_string($ad)) return 'ad-gecersiz';
    $ad = trim($ad);
    if (!preg_match('/^[\p{L}\p{N}_]{3,16}$/u', $ad)) return 'ad-gecersiz';
    if (kufur_var_mi($ad)) return 'kufur';
    return null;
}

function karakter_gecerli(mixed $k): bool
{
    return is_string($k) && preg_match('/^[A-Za-z0-9_-]{1,32}$/', $k) === 1;
}

function cihaz_gecerli(mixed $c): bool
{
    return is_string($c) && preg_match('/^[A-Za-z0-9_-]{8,64}$/', $c) === 1;
}
