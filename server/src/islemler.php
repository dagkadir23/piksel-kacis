<?php
declare(strict_types=1);
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/kimlik.php';
require_once __DIR__ . '/dogrulama.php';
require_once __DIR__ . '/arkadas.php';

const MAX_BOLUM = 150;
const MIN_SURE_MS = 8000;

class HttpHata extends Exception
{
    public function __construct(public int $kod, public string $kodAdi) { parent::__construct($kodAdi); }
}

/** Genel (Bearer'sız) uçlar için IP başına dakikada 120. */
function ip_siniri_genel(): void
{
    if (!istek_siniri('ip:' . istemci_ip(), 120, 60)) throw new HttpHata(429, 'cok-istek');
}

function yetkili_oyuncu(): array
{
    $o = oyuncu_bul_token();
    if (!$o) throw new HttpHata(401, 'yetkisiz');
    if (!istek_siniri('o:' . $o['id'], 30, 60)) throw new HttpHata(429, 'cok-istek');
    db()->prepare('UPDATE oyuncular SET son_gorulme = ? WHERE id = ?')->execute([time(), $o['id']]);
    return $o;
}

/** İlerleme sırası (1 tabanlı); henüz bölüm geçmemişse null. */
function sira_ilerleme(array $o): ?int
{
    if ((int)$o['en_ileri_bolum'] < 1) return null;
    $pdo = db();
    $e = (int)$o['en_ileri_bolum']; $y = (int)$o['toplam_yildiz']; $u = (int)$o['en_ileriye_ulasma']; $id = (int)$o['id'];
    $q = [
        ['SELECT COUNT(*) FROM oyuncular WHERE en_ileri_bolum > ?', [$e]],
        ['SELECT COUNT(*) FROM oyuncular WHERE en_ileri_bolum = ? AND toplam_yildiz > ?', [$e, $y]],
        ['SELECT COUNT(*) FROM oyuncular WHERE en_ileri_bolum = ? AND toplam_yildiz = ? AND en_ileriye_ulasma < ?', [$e, $y, $u]],
        ['SELECT COUNT(*) FROM oyuncular WHERE en_ileri_bolum = ? AND toplam_yildiz = ? AND en_ileriye_ulasma = ? AND id < ?', [$e, $y, $u, $id]],
    ];
    $n = 0;
    foreach ($q as [$sql, $p]) { $st = $pdo->prepare($sql); $st->execute($p); $n += (int)$st->fetchColumn(); }
    return $n + 1;
}

function sira_yildiz(array $o): ?int
{
    if ((int)$o['en_ileri_bolum'] < 1) return null;
    $pdo = db();
    $e = (int)$o['en_ileri_bolum']; $y = (int)$o['toplam_yildiz']; $u = (int)$o['en_ileriye_ulasma']; $id = (int)$o['id'];
    $q = [
        ['SELECT COUNT(*) FROM oyuncular WHERE toplam_yildiz > ?', [$y]],
        ['SELECT COUNT(*) FROM oyuncular WHERE toplam_yildiz = ? AND en_ileri_bolum > ?', [$y, $e]],
        ['SELECT COUNT(*) FROM oyuncular WHERE toplam_yildiz = ? AND en_ileri_bolum = ? AND en_ileriye_ulasma < ?', [$y, $e, $u]],
        ['SELECT COUNT(*) FROM oyuncular WHERE toplam_yildiz = ? AND en_ileri_bolum = ? AND en_ileriye_ulasma = ? AND id < ?', [$y, $e, $u, $id]],
    ];
    $n = 0;
    foreach ($q as [$sql, $p]) { $st = $pdo->prepare($sql); $st->execute($p); $n += (int)$st->fetchColumn(); }
    return $n + 1;
}

function profil_dizi(array $o): array
{
    return [
        'oyuncuId' => (int)$o['id'],
        'ad' => $o['ad'],
        'karakter' => $o['karakter'],
        'enIleriBolum' => (int)$o['en_ileri_bolum'],
        'yildiz' => (int)$o['toplam_yildiz'],
        'sira' => sira_ilerleme($o),
        'arkadasKodu' => $o['arkadas_kodu'],
    ];
}

function oyuncu_getir(int $id): ?array
{
    $st = db()->prepare('SELECT * FROM oyuncular WHERE id = ?');
    $st->execute([$id]);
    return $st->fetch() ?: null;
}

function uygun_rastgele_ad(): string
{
    $st = db()->prepare('SELECT 1 FROM oyuncular WHERE ad_kucuk = ?');
    for ($i = 0; $i < 50; $i++) {
        $ad = 'Oyuncu' . random_int(1000, 9999);
        $st->execute([ad_anahtari($ad)]);
        if (!$st->fetchColumn()) return $ad;
    }
    return 'Oyuncu' . random_int(100000, 999999);
}

/* ---------- Uçlar ---------- */

function uc_kayit(array $g): array
{
    $pdo = db();
    if (!cihaz_gecerli($g['cihazId'] ?? null)) throw new HttpHata(400, 'cihaz-gecersiz');
    $karakter = $g['karakter'] ?? 'varsayilan';
    if (!karakter_gecerli($karakter)) throw new HttpHata(400, 'karakter-gecersiz');
    $cihaz = $g['cihazId'];

    $st = $pdo->prepare('SELECT * FROM oyuncular WHERE cihaz_id = ?');
    $st->execute([$cihaz]);
    $var = $st->fetch();
    if ($var) {
        // Aynı cihaz: aynı hesap. Token düz saklanmadığı için yeni token üretilip eskisi geçersiz kılınır.
        if (!istek_siniri('o:' . $var['id'], 30, 60)) throw new HttpHata(429, 'cok-istek');
        $token = token_uret();
        $pdo->prepare('UPDATE oyuncular SET token_karma = ?, son_gorulme = ? WHERE id = ?')
            ->execute([token_karma($token), time(), $var['id']]);
        return ['oyuncuId' => (int)$var['id'], 'token' => $token, 'ad' => $var['ad'], 'arkadasKodu' => $var['arkadas_kodu'], 'adDegisti' => false, 'mevcut' => true];
    }

    if (!istek_siniri('kayit:' . istemci_ip(), (int)(getenv('PIKSEL_KAYIT_LIMIT') ?: 10), 3600)) throw new HttpHata(429, 'cok-istek');

    $ad = is_string($g['ad'] ?? null) ? trim($g['ad']) : '';
    $sebep = ad_denetle($ad);
    $adDegisti = false;
    $simdi = time();
    for ($deneme = 0; $deneme < 5; $deneme++) {
        if ($sebep === null) {
            $st = $pdo->prepare('SELECT 1 FROM oyuncular WHERE ad_kucuk = ?');
            $st->execute([ad_anahtari($ad)]);
            if ($st->fetchColumn()) $sebep = 'ad-alinmis';
        }
        if ($sebep !== null) { $ad = uygun_rastgele_ad(); $adDegisti = true; }
        $token = token_uret();
        try {
            $pdo->prepare('INSERT INTO oyuncular (cihaz_id, token_karma, ad, ad_kucuk, karakter, en_ileriye_ulasma, olusturma, son_gorulme, arkadas_kodu)
                           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
                ->execute([$cihaz, token_karma($token), $ad, ad_anahtari($ad), $karakter, $simdi, $simdi, $simdi, $kod = kod_uret($pdo)]);
            $id = (int)$pdo->lastInsertId();
            $r = ['oyuncuId' => $id, 'token' => $token, 'ad' => $ad, 'arkadasKodu' => $kod, 'adDegisti' => $adDegisti, 'mevcut' => false];
            if ($adDegisti && $sebep) $r['adSebep'] = $sebep;
            return $r;
        } catch (PDOException $e) {
            // Yarış: aynı cihaz ya da aynı ad eşzamanlı eklendi
            $st = $pdo->prepare('SELECT * FROM oyuncular WHERE cihaz_id = ?');
            $st->execute([$cihaz]);
            if ($st->fetch()) return uc_kayit($g);
            $sebep = 'ad-alinmis';
        }
    }
    throw new HttpHata(500, 'sunucu-hatasi');
}

function uc_profil_guncelle(array $g): array
{
    $o = yetkili_oyuncu();
    $pdo = db();
    $ad = $o['ad']; $kucuk = $o['ad_kucuk']; $karakter = $o['karakter'];
    if (array_key_exists('ad', $g)) {
        $yeni = is_string($g['ad']) ? trim($g['ad']) : $g['ad'];
        if ($err = ad_denetle($yeni)) throw new HttpHata(400, $err);
        $k = ad_anahtari($yeni);
        if ($k !== $o['ad_kucuk']) {
            $st = $pdo->prepare('SELECT 1 FROM oyuncular WHERE ad_kucuk = ? AND id <> ?');
            $st->execute([$k, $o['id']]);
            if ($st->fetchColumn()) throw new HttpHata(409, 'ad-alinmis');
        }
        $ad = $yeni; $kucuk = $k;
    }
    if (array_key_exists('karakter', $g)) {
        if (!karakter_gecerli($g['karakter'])) throw new HttpHata(400, 'karakter-gecersiz');
        $karakter = $g['karakter'];
    }
    try {
        $pdo->prepare('UPDATE oyuncular SET ad = ?, ad_kucuk = ?, karakter = ? WHERE id = ?')->execute([$ad, $kucuk, $karakter, $o['id']]);
    } catch (PDOException $e) {
        throw new HttpHata(409, 'ad-alinmis');
    }
    return ['profil' => profil_dizi(oyuncu_getir((int)$o['id']))];
}

function uc_profil_getir(int $id): array
{
    ip_siniri_genel();
    $o = oyuncu_getir($id);
    if (!$o) throw new HttpHata(404, 'bulunamadi');
    return ['profil' => profil_dizi($o)];
}

function uc_bolum(array $g): array
{
    $o = yetkili_oyuncu();
    $pdo = db();
    $b = $g['bolum'] ?? null; $y = $g['yildiz'] ?? null; $s = $g['sureMs'] ?? null;
    if (!is_int($b) || $b < 1 || $b > MAX_BOLUM) throw new HttpHata(400, 'bolum-gecersiz');
    if (!is_int($y) || $y < 0 || $y > 3) throw new HttpHata(400, 'yildiz-gecersiz');
    if (!is_int($s) && !(is_float($s) && is_finite($s))) throw new HttpHata(400, 'sure-gecersiz');
    $s = (int)round($s);
    if ($s < MIN_SURE_MS) throw new HttpHata(400, 'sure-kisa');
    if ($s > 86400000) throw new HttpHata(400, 'sure-gecersiz');

    $pdo->exec('BEGIN IMMEDIATE');
    try {
        $o = oyuncu_getir((int)$o['id']); // taze değer
        if ($b > (int)$o['en_ileri_bolum'] + 1) throw new HttpHata(400, 'bolum-atlama');
        $simdi = time();
        $st = $pdo->prepare('SELECT yildiz, en_iyi_sure_ms FROM bolumler WHERE oyuncu_id = ? AND bolum = ?');
        $st->execute([$o['id'], $b]);
        $eski = $st->fetch();
        if ($eski) {
            $yy = max((int)$eski['yildiz'], $y);
            $ss = min((int)$eski['en_iyi_sure_ms'], $s);
            $pdo->prepare('UPDATE bolumler SET yildiz = ?, en_iyi_sure_ms = ?, tamamlanma = ? WHERE oyuncu_id = ? AND bolum = ?')
                ->execute([$yy, $ss, $simdi, $o['id'], $b]);
            $fark = $yy - (int)$eski['yildiz'];
        } else {
            $pdo->prepare('INSERT INTO bolumler (oyuncu_id, bolum, yildiz, en_iyi_sure_ms, tamamlanma) VALUES (?, ?, ?, ?, ?)')
                ->execute([$o['id'], $b, $y, $s, $simdi]);
            $fark = $y;
        }
        if ($b > (int)$o['en_ileri_bolum']) {
            $pdo->prepare('UPDATE oyuncular SET en_ileri_bolum = ?, toplam_yildiz = toplam_yildiz + ?, en_ileriye_ulasma = ? WHERE id = ?')
                ->execute([$b, $fark, $simdi, $o['id']]);
        } elseif ($fark > 0) {
            $pdo->prepare('UPDATE oyuncular SET toplam_yildiz = toplam_yildiz + ? WHERE id = ?')->execute([$fark, $o['id']]);
        }
        $pdo->exec('COMMIT');
    } catch (Throwable $e) {
        $pdo->exec('ROLLBACK');
        throw $e;
    }
    $o = oyuncu_getir((int)$o['id']);
    return ['enIleriBolum' => (int)$o['en_ileri_bolum'], 'yildiz' => (int)$o['toplam_yildiz'], 'sira' => sira_ilerleme($o)];
}

function uc_siralama(array $q): array
{
    $ben = oyuncu_bul_token();
    if ($ben) {
        if (!istek_siniri('o:' . $ben['id'], 30, 60)) throw new HttpHata(429, 'cok-istek');
    } else {
        ip_siniri_genel();
    }
    $tur = $q['tur'] ?? 'ilerleme';
    if ($tur !== 'ilerleme' && $tur !== 'yildiz') throw new HttpHata(400, 'tur-gecersiz');
    $limit = isset($q['limit']) ? (int)$q['limit'] : 50;
    $limit = max(1, min(100, $limit));
    $sirala = $tur === 'ilerleme'
        ? 'en_ileri_bolum DESC, toplam_yildiz DESC, en_ileriye_ulasma ASC, id ASC'
        : 'toplam_yildiz DESC, en_ileri_bolum DESC, en_ileriye_ulasma ASC, id ASC';
    if (($q['kapsam'] ?? '') === 'arkadas') {
        if (!$ben) throw new HttpHata(401, 'yetkisiz');
        $ids = arkadas_idleri((int)$ben['id']);
        $ids[] = (int)$ben['id'];
        $in = implode(',', array_map('intval', $ids));
        $st = db()->prepare("SELECT * FROM oyuncular WHERE id IN ($in) AND en_ileri_bolum >= 1 ORDER BY $sirala LIMIT $limit");
    } else {
        $st = db()->prepare("SELECT * FROM oyuncular WHERE en_ileri_bolum >= 1 ORDER BY $sirala LIMIT $limit");
    }
    $st->execute();
    $liste = [];
    $i = 0;
    foreach ($st->fetchAll() as $r) {
        $liste[] = ['sira' => ++$i, 'oyuncuId' => (int)$r['id'], 'ad' => $r['ad'], 'karakter' => $r['karakter'],
                    'enIleriBolum' => (int)$r['en_ileri_bolum'], 'yildiz' => (int)$r['toplam_yildiz']];
    }
    $benDizi = null;
    if ($ben) {
        $ben = oyuncu_getir((int)$ben['id']);
        $benSira = $tur === 'ilerleme' ? sira_ilerleme($ben) : sira_yildiz($ben);
        if (isset($ids)) { // arkadaş kapsamı: sıra arkadaşlar + ben içinde
            $benSira = null;
            foreach ($liste as $l) if ($l['oyuncuId'] === (int)$ben['id']) $benSira = $l['sira'];
            if ($benSira === null && (int)$ben['en_ileri_bolum'] >= 1) $benSira = arkadas_sirasi($ben, $ids, $tur);
        }
        $benDizi = ['sira' => $benSira, 'oyuncuId' => (int)$ben['id'], 'ad' => $ben['ad'],
                    'karakter' => $ben['karakter'], 'enIleriBolum' => (int)$ben['en_ileri_bolum'], 'yildiz' => (int)$ben['toplam_yildiz']];
    }
    return ['liste' => $liste, 'ben' => $benDizi];
}
