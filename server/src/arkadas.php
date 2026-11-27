<?php
declare(strict_types=1);
// Arkadaş sistemi ve hayalet uçları (islemler.php içindeki yardımcıları kullanır; çağrılma anında yüklüdür).

const KOD_ALFABE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 0/O ve 1/I yok
const MAX_ARKADAS = 100;
const MAX_BEKLEYEN = 50;
const HAYALET_MAX_BAYT = 65536;

function kod_uret(PDO $pdo): string
{
    $st = $pdo->prepare('SELECT 1 FROM oyuncular WHERE arkadas_kodu = ?');
    for ($d = 0; $d < 100; $d++) {
        $k = '';
        for ($i = 0; $i < 6; $i++) $k .= KOD_ALFABE[random_int(0, 31)];
        $st->execute([$k]);
        if (!$st->fetchColumn()) return $k;
    }
    throw new RuntimeException('arkadas kodu uretilemedi');
}

/** Kabul edilmiş arkadaşların id listesi. */
function arkadas_idleri(int $id): array
{
    $st = db()->prepare("SELECT alici_id AS x FROM arkadasliklar WHERE gonderen_id = ? AND durum = 'kabul'
                         UNION SELECT gonderen_id FROM arkadasliklar WHERE alici_id = ? AND durum = 'kabul'");
    $st->execute([$id, $id]);
    return array_map('intval', $st->fetchAll(PDO::FETCH_COLUMN));
}

function arkadas_mi(int $a, int $b): bool
{
    $st = db()->prepare("SELECT 1 FROM arkadasliklar WHERE durum = 'kabul' AND ((gonderen_id = ? AND alici_id = ?) OR (gonderen_id = ? AND alici_id = ?))");
    $st->execute([$a, $b, $b, $a]);
    return (bool)$st->fetchColumn();
}

/** Arkadaş kapsamında (arkadaşlar + ben) sıra; ben liste dışında kaldıysa. */
function arkadas_sirasi(array $ben, array $ids, string $tur): int
{
    $in = implode(',', array_map('intval', $ids));
    $e = (int)$ben['en_ileri_bolum']; $y = (int)$ben['toplam_yildiz']; $u = (int)$ben['en_ileriye_ulasma']; $id = (int)$ben['id'];
    $w = $tur === 'ilerleme'
        ? "(en_ileri_bolum > $e OR (en_ileri_bolum = $e AND (toplam_yildiz > $y OR (toplam_yildiz = $y AND (en_ileriye_ulasma < $u OR (en_ileriye_ulasma = $u AND id < $id))))))"
        : "(toplam_yildiz > $y OR (toplam_yildiz = $y AND (en_ileri_bolum > $e OR (en_ileri_bolum = $e AND (en_ileriye_ulasma < $u OR (en_ileriye_ulasma = $u AND id < $id))))))";
    return 1 + (int)db()->query("SELECT COUNT(*) FROM oyuncular WHERE id IN ($in) AND id <> $id AND en_ileri_bolum >= 1 AND $w")->fetchColumn();
}

function ozet_dizi(array $r): array
{
    return ['oyuncuId' => (int)$r['id'], 'ad' => $r['ad'], 'karakter' => $r['karakter'],
            'enIleriBolum' => (int)$r['en_ileri_bolum'], 'yildiz' => (int)$r['toplam_yildiz'], 'sonGorulme' => (int)$r['son_gorulme']];
}

function bekleyen_say(string $kolon, int $id): int
{
    $st = db()->prepare("SELECT COUNT(*) FROM arkadasliklar WHERE $kolon = ? AND durum = 'bekliyor'");
    $st->execute([$id]);
    return (int)$st->fetchColumn();
}

function uc_arkadas_ekle(array $g): array
{
    $ben = yetkili_oyuncu();
    $pdo = db();
    if (isset($g['kod']) && is_string($g['kod'])) {
        $kod = strtoupper(trim($g['kod']));
        if (!preg_match('/^[A-Z2-9]{6}$/', $kod)) throw new HttpHata(400, 'kod-gecersiz');
        $st = $pdo->prepare('SELECT * FROM oyuncular WHERE arkadas_kodu = ?'); $st->execute([$kod]);
    } elseif (isset($g['ad']) && is_string($g['ad'])) {
        $st = $pdo->prepare('SELECT * FROM oyuncular WHERE ad_kucuk = ?'); $st->execute([ad_anahtari(trim($g['ad']))]);
    } else {
        throw new HttpHata(400, 'kod-gecersiz');
    }
    $hedef = $st->fetch();
    if (!$hedef) throw new HttpHata(404, 'bulunamadi');
    $b = (int)$ben['id']; $h = (int)$hedef['id'];
    if ($b === $h) throw new HttpHata(400, 'kendi-kodun');

    $pdo->exec('BEGIN IMMEDIATE');
    try {
        $st = $pdo->prepare('SELECT gonderen_id, durum FROM arkadasliklar WHERE (gonderen_id = ? AND alici_id = ?) OR (gonderen_id = ? AND alici_id = ?)');
        $st->execute([$b, $h, $h, $b]);
        $var = $st->fetch();
        $sonuc = 'gonderildi';
        if ($var && $var['durum'] === 'kabul') {
            $sonuc = 'zaten-arkadas';
        } elseif ($var && (int)$var['gonderen_id'] === $h) {
            if (count(arkadas_idleri($b)) >= MAX_ARKADAS || count(arkadas_idleri($h)) >= MAX_ARKADAS) throw new HttpHata(409, 'arkadas-siniri');
            $pdo->prepare("UPDATE arkadasliklar SET durum = 'kabul', zaman = ? WHERE gonderen_id = ? AND alici_id = ?")->execute([time(), $h, $b]);
            $sonuc = 'karsilikli-kabul';
        } elseif (!$var) {
            if (bekleyen_say('gonderen_id', $b) >= MAX_BEKLEYEN || bekleyen_say('alici_id', $h) >= MAX_BEKLEYEN) throw new HttpHata(409, 'istek-siniri');
            $pdo->prepare("INSERT INTO arkadasliklar (gonderen_id, alici_id, durum, zaman) VALUES (?, ?, 'bekliyor', ?)")->execute([$b, $h, time()]);
        }
        $pdo->exec('COMMIT');
    } catch (Throwable $e) { $pdo->exec('ROLLBACK'); throw $e; }
    return ['durum' => $sonuc];
}

function uc_arkadas_yanit(array $g): array
{
    $ben = yetkili_oyuncu();
    $pdo = db();
    if (!is_int($g['oyuncuId'] ?? null) || !is_bool($g['kabul'] ?? null)) throw new HttpHata(400, 'govde-gecersiz');
    $b = (int)$ben['id']; $h = $g['oyuncuId'];
    $st = $pdo->prepare("SELECT 1 FROM arkadasliklar WHERE gonderen_id = ? AND alici_id = ? AND durum = 'bekliyor'");
    $st->execute([$h, $b]);
    if (!$st->fetchColumn()) throw new HttpHata(404, 'bulunamadi');
    if ($g['kabul']) {
        if (count(arkadas_idleri($b)) >= MAX_ARKADAS || count(arkadas_idleri($h)) >= MAX_ARKADAS) throw new HttpHata(409, 'arkadas-siniri');
        $pdo->prepare("UPDATE arkadasliklar SET durum = 'kabul', zaman = ? WHERE gonderen_id = ? AND alici_id = ?")->execute([time(), $h, $b]);
    } else {
        $pdo->prepare('DELETE FROM arkadasliklar WHERE gonderen_id = ? AND alici_id = ?')->execute([$h, $b]);
    }
    return ['ok' => true];
}

function uc_arkadas_sil(array $g): array
{
    $ben = yetkili_oyuncu();
    if (!is_int($g['oyuncuId'] ?? null)) throw new HttpHata(400, 'govde-gecersiz');
    $b = (int)$ben['id']; $h = $g['oyuncuId'];
    $n = db()->prepare('DELETE FROM arkadasliklar WHERE (gonderen_id = ? AND alici_id = ?) OR (gonderen_id = ? AND alici_id = ?)');
    $n->execute([$b, $h, $h, $b]);
    return ['ok' => true];
}

function uc_arkadas_liste(): array
{
    $ben = yetkili_oyuncu();
    $pdo = db();
    $b = (int)$ben['id'];
    $getir = function (array $ids) use ($pdo): array {
        if (!$ids) return [];
        $in = implode(',', array_map('intval', $ids));
        return array_map('ozet_dizi', $pdo->query("SELECT * FROM oyuncular WHERE id IN ($in) ORDER BY ad_kucuk")->fetchAll());
    };
    $ids = function (string $sql) use ($pdo, $b): array {
        $st = $pdo->prepare($sql); $st->execute([$b]);
        return array_map('intval', $st->fetchAll(PDO::FETCH_COLUMN));
    };
    $gelen = $ids("SELECT gonderen_id FROM arkadasliklar WHERE alici_id = ? AND durum = 'bekliyor'");
    $giden = $ids("SELECT alici_id FROM arkadasliklar WHERE gonderen_id = ? AND durum = 'bekliyor'");
    $simdi = time();
    $pdo->prepare('DELETE FROM olaylar WHERE zaman < ?')->execute([$simdi - 30 * 86400]);
    $st = $pdo->prepare('SELECT o.tur, o.kaynak_id, y.ad, o.bolum, o.sure_ms, o.zaman FROM olaylar o JOIN oyuncular y ON y.id = o.kaynak_id
                         WHERE o.alici_id = ? ORDER BY o.zaman DESC, o.id DESC LIMIT 50');
    $st->execute([$b]);
    $olaylar = [];
    foreach ($st->fetchAll() as $r) {
        $olaylar[] = ['tur' => $r['tur'], 'oyuncuId' => (int)$r['kaynak_id'], 'ad' => $r['ad'], 'bolum' => (int)$r['bolum'],
                      'sureMs' => (int)$r['sure_ms'], 'zaman' => (int)$r['zaman']];
    }
    return ['arkadaslar' => $getir(arkadas_idleri($b)), 'gelen' => $getir($gelen), 'giden' => $getir($giden), 'olaylar' => $olaylar];
}

/* ---------- Hayalet ---------- */

function uc_hayalet_kaydet(array $g): array
{
    $ben = yetkili_oyuncu();
    $pdo = db();
    $bolum = $g['bolum'] ?? null; $sure = $g['sureMs'] ?? null; $veri = $g['veri'] ?? null;
    if (!is_int($bolum) || $bolum < 1 || $bolum > MAX_BOLUM) throw new HttpHata(400, 'bolum-gecersiz');
    if (!is_int($sure) || $sure < MIN_SURE_MS || $sure > 86400000) throw new HttpHata(400, 'sure-kisa');
    if (!is_string($veri) || $veri === '') throw new HttpHata(400, 'veri-gecersiz');
    $ham = base64_decode($veri, true);
    if ($ham === false) throw new HttpHata(400, 'veri-gecersiz');
    if (strlen($ham) > HAYALET_MAX_BAYT) throw new HttpHata(413, 'cok-buyuk');
    if (strlen($ham) < 4) throw new HttpHata(400, 'veri-gecersiz');
    // Başlık: ilk 2 bayt = örnek sayısı (uint16, küçük-endian). ~30 Hz → örnek ≈ sureMs / 33.3
    $n = unpack('v', $ham)[1];
    if ($n < 1 || strlen($ham) < 2 + $n) throw new HttpHata(400, 'veri-gecersiz');
    $beklenen = $n * (1000 / 30);
    if (abs($sure - $beklenen) > 0.10 * $beklenen) throw new HttpHata(400, 'sure-tutarsiz');

    $b = (int)$ben['id'];
    $st = $pdo->prepare('SELECT en_iyi_sure_ms FROM bolumler WHERE oyuncu_id = ? AND bolum = ?');
    $st->execute([$b, $bolum]);
    $en = $st->fetchColumn();
    if ($en === false) throw new HttpHata(400, 'bolum-tamamlanmadi');
    if ($sure < (int)$en - 50) throw new HttpHata(400, 'sure-tutarsiz'); // bildirilen en iyi süreden hızlı olamaz

    $st = $pdo->prepare('SELECT sure_ms FROM hayaletler WHERE oyuncu_id = ? AND bolum = ?');
    $st->execute([$b, $bolum]);
    $eski = $st->fetchColumn();
    if ($eski !== false && $sure >= (int)$eski) return ['kaydedildi' => false];

    $pdo->exec('BEGIN IMMEDIATE');
    try {
        $simdi = time();
        $pdo->prepare('INSERT INTO hayaletler (oyuncu_id, bolum, sure_ms, veri, zaman) VALUES (?, ?, ?, ?, ?)
                       ON CONFLICT(oyuncu_id, bolum) DO UPDATE SET sure_ms = excluded.sure_ms, veri = excluded.veri, zaman = excluded.zaman')
            ->execute([$b, $bolum, $sure, $ham, $simdi]);
        // Rekor kırıldı: yeni süremle geçtiğim (önceden geçmediğim) arkadaşlara olay
        $ark = arkadas_idleri($b);
        if ($ark) {
            $in = implode(',', array_map('intval', $ark));
            $st = $pdo->prepare("SELECT oyuncu_id FROM hayaletler WHERE bolum = ? AND oyuncu_id IN ($in) AND sure_ms > ? AND (? IS NULL OR sure_ms <= ?)");
            $st->execute([$bolum, $sure, $eski === false ? null : (int)$eski, $eski === false ? null : (int)$eski]);
            $ins = $pdo->prepare("INSERT INTO olaylar (alici_id, tur, kaynak_id, bolum, sure_ms, zaman) VALUES (?, 'rekor-kirildi', ?, ?, ?, ?)");
            foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $alici) $ins->execute([$alici, $b, $bolum, $sure, $simdi]);
        }
        $pdo->exec('COMMIT');
    } catch (Throwable $e) { $pdo->exec('ROLLBACK'); throw $e; }
    return ['kaydedildi' => true];
}

function uc_hayalet_getir(int $oyuncuId, int $bolum): array
{
    $ben = yetkili_oyuncu();
    $b = (int)$ben['id'];
    if ($oyuncuId !== $b && !arkadas_mi($b, $oyuncuId)) throw new HttpHata(403, 'yasak');
    $st = db()->prepare('SELECT o.id, o.ad, o.karakter, h.sure_ms, h.veri FROM hayaletler h JOIN oyuncular o ON o.id = h.oyuncu_id WHERE h.oyuncu_id = ? AND h.bolum = ?');
    $st->execute([$oyuncuId, $bolum]);
    $r = $st->fetch();
    if (!$r) throw new HttpHata(404, 'bulunamadi');
    return ['oyuncuId' => (int)$r['id'], 'ad' => $r['ad'], 'karakter' => $r['karakter'], 'sureMs' => (int)$r['sure_ms'], 'veri' => base64_encode($r['veri'])];
}

function uc_hayalet_arkadaslar(int $bolum): array
{
    $ben = yetkili_oyuncu();
    $ark = arkadas_idleri((int)$ben['id']);
    if (!$ark) return ['liste' => []];
    $in = implode(',', array_map('intval', $ark));
    $st = db()->prepare("SELECT o.id, o.ad, o.karakter, h.sure_ms FROM hayaletler h JOIN oyuncular o ON o.id = h.oyuncu_id
                         WHERE h.bolum = ? AND h.oyuncu_id IN ($in) ORDER BY h.sure_ms ASC");
    $st->execute([$bolum]);
    $liste = [];
    foreach ($st->fetchAll() as $r) $liste[] = ['oyuncuId' => (int)$r['id'], 'ad' => $r['ad'], 'karakter' => $r['karakter'], 'sureMs' => (int)$r['sure_ms']];
    return ['liste' => $liste];
}
