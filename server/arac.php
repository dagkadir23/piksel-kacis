<?php
declare(strict_types=1);
// Yönetim aracı (yalnızca komut satırı):
//   php arac.php ad-degistir <id> <ad> | sil <id> | ilk [adet]
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once __DIR__ . '/src/islemler.php';

$a = $argv;
$komut = $a[1] ?? '';
$pdo = db();
switch ($komut) {
    case 'ad-degistir':
        $id = (int)($a[2] ?? 0); $ad = trim($a[3] ?? '');
        if (!$id || $ad === '') { fwrite(STDERR, "Kullanım: ad-degistir <id> <ad>\n"); exit(1); }
        // Yönetici küfür/biçim kuralını da uygular; yalnızca benzersizlik denetlenir.
        if ($e = ad_denetle($ad)) { fwrite(STDERR, "Ad reddedildi: $e\n"); exit(1); }
        $st = $pdo->prepare('SELECT 1 FROM oyuncular WHERE ad_kucuk = ? AND id <> ?');
        $st->execute([ad_anahtari($ad), $id]);
        if ($st->fetchColumn()) { fwrite(STDERR, "Ad alınmış\n"); exit(1); }
        $n = $pdo->prepare('UPDATE oyuncular SET ad = ?, ad_kucuk = ? WHERE id = ?');
        $n->execute([$ad, ad_anahtari($ad), $id]);
        echo $n->rowCount() ? "Tamam\n" : "Oyuncu yok\n";
        break;
    case 'sil':
        $id = (int)($a[2] ?? 0);
        if (!$id) { fwrite(STDERR, "Kullanım: sil <id>\n"); exit(1); }
        $n = $pdo->prepare('DELETE FROM oyuncular WHERE id = ?');
        $n->execute([$id]);
        echo $n->rowCount() ? "Silindi\n" : "Oyuncu yok\n";
        break;
    case 'ilk':
        $adet = max(1, min(1000, (int)($a[2] ?? 20)));
        $st = $pdo->query("SELECT id, ad, en_ileri_bolum, toplam_yildiz, datetime(son_gorulme,'unixepoch') s FROM oyuncular WHERE en_ileri_bolum >= 1 ORDER BY en_ileri_bolum DESC, toplam_yildiz DESC, en_ileriye_ulasma ASC, id ASC LIMIT $adet");
        $i = 0;
        foreach ($st as $r) printf("%3d. #%-6d %-16s bolum %3d  yildiz %4d  son %s\n", ++$i, $r['id'], $r['ad'], $r['en_ileri_bolum'], $r['toplam_yildiz'], $r['s']);
        break;
    default:
        fwrite(STDERR, "Komutlar: ad-degistir <id> <ad> | sil <id> | ilk [adet]\n");
        exit(1);
}
