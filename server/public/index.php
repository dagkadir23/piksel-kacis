<?php
declare(strict_types=1);
require_once __DIR__ . '/../src/islemler.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
// Kimlik Bearer ile, çerez yok: her kökene (file://, null, localhost:5173, WebView) izin güvenli.
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Authorization, Content-Type');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Max-Age: 86400');

function yanit(int $kod, array $veri): never
{
    http_response_code($kod);
    echo json_encode($veri, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

$yontem = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($yontem === 'OPTIONS') { http_response_code(204); exit; }

$yol = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$yol = preg_replace('#^/api(?=/|$)#', '', $yol) ?? $yol;
$yol = '/' . trim($yol, '/');

try {
    $gövde = [];
    if ($yontem === 'POST') {
        $sinir = $yol === '/hayalet' ? 98304 : 4096; // 64 KB ikili veri = ~87 KB base64
        $ham = file_get_contents('php://input', false, null, 0, $sinir + 1) ?: '';
        if (strlen($ham) > $sinir) throw new HttpHata(413, 'cok-buyuk');
        if ($ham !== '') {
            $gövde = json_decode($ham, true);
            if (!is_array($gövde)) throw new HttpHata(400, 'json-gecersiz');
        }
    }

    if ($yol === '/kayit' && $yontem === 'POST') yanit(200, uc_kayit($gövde));
    if ($yol === '/profil' && $yontem === 'POST') yanit(200, uc_profil_guncelle($gövde));
    if (preg_match('#^/profil/(\d{1,12})$#', $yol, $m) && $yontem === 'GET') yanit(200, uc_profil_getir((int)$m[1]));
    if ($yol === '/bolum' && $yontem === 'POST') yanit(200, uc_bolum($gövde));
    if ($yol === '/siralama' && $yontem === 'GET') yanit(200, uc_siralama($_GET));
    if ($yol === '/arkadas/ekle' && $yontem === 'POST') yanit(200, uc_arkadas_ekle($gövde));
    if ($yol === '/arkadas/yanit' && $yontem === 'POST') yanit(200, uc_arkadas_yanit($gövde));
    if ($yol === '/arkadas/sil' && $yontem === 'POST') yanit(200, uc_arkadas_sil($gövde));
    if ($yol === '/arkadas' && $yontem === 'GET') yanit(200, uc_arkadas_liste());
    if ($yol === '/hayalet' && $yontem === 'POST') yanit(200, uc_hayalet_kaydet($gövde));
    if (preg_match('#^/hayalet/arkadaslar/(\d{1,3})$#', $yol, $m) && $yontem === 'GET') yanit(200, uc_hayalet_arkadaslar((int)$m[1]));
    if (preg_match('#^/hayalet/(\d{1,12})/(\d{1,3})$#', $yol, $m) && $yontem === 'GET') yanit(200, uc_hayalet_getir((int)$m[1], (int)$m[2]));
    if ($yol === '/saglik' && $yontem === 'GET') { db(); yanit(200, ['tamam' => true]); }

    throw new HttpHata(404, 'bulunamadi');
} catch (HttpHata $e) {
    yanit($e->kod, ['hata' => $e->kodAdi]);
} catch (Throwable $e) {
    error_log('piksel-api: ' . $e);
    yanit(500, ['hata' => 'sunucu-hatasi']);
}
