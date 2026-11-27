<?php
declare(strict_types=1);

/** Veri klasörü: PIKSEL_VERI ortam değişkeni ya da server/veri (web kökü dışında). */
function veri_dizini(): string
{
    $d = getenv('PIKSEL_VERI') ?: dirname(__DIR__) . '/veri';
    if (!is_dir($d)) {
        @mkdir($d, 0750, true);
    }
    return $d;
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo) return $pdo;
    $pdo = new PDO('sqlite:' . veri_dizini() . '/piksel.sqlite', null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA busy_timeout = 5000');
    $pdo->exec('PRAGMA journal_mode = WAL');
    $pdo->exec('PRAGMA synchronous = NORMAL');
    $pdo->exec('PRAGMA foreign_keys = ON');
    goc($pdo);
    return $pdo;
}

/** Sürümlü göç: PRAGMA user_version. Yeni değişiklik = listeye yeni eleman ekle. */
function goc(PDO $pdo): void
{
    $göçler = [
        // 1
        'CREATE TABLE oyuncular (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            cihaz_id TEXT NOT NULL UNIQUE,
            token_karma TEXT NOT NULL,
            ad TEXT NOT NULL,
            ad_kucuk TEXT NOT NULL UNIQUE,
            karakter TEXT NOT NULL DEFAULT \'varsayilan\',
            en_ileri_bolum INTEGER NOT NULL DEFAULT 0,
            toplam_yildiz INTEGER NOT NULL DEFAULT 0,
            en_ileriye_ulasma INTEGER NOT NULL,
            olusturma INTEGER NOT NULL,
            son_gorulme INTEGER NOT NULL
        );
        CREATE UNIQUE INDEX ix_oyuncu_token ON oyuncular(token_karma);
        CREATE INDEX ix_sira_ilerleme ON oyuncular(en_ileri_bolum DESC, toplam_yildiz DESC, en_ileriye_ulasma ASC, id ASC);
        CREATE INDEX ix_sira_yildiz ON oyuncular(toplam_yildiz DESC, en_ileri_bolum DESC, en_ileriye_ulasma ASC, id ASC);
        CREATE TABLE bolumler (
            oyuncu_id INTEGER NOT NULL REFERENCES oyuncular(id) ON DELETE CASCADE,
            bolum INTEGER NOT NULL,
            yildiz INTEGER NOT NULL,
            en_iyi_sure_ms INTEGER NOT NULL,
            tamamlanma INTEGER NOT NULL,
            PRIMARY KEY (oyuncu_id, bolum)
        ) WITHOUT ROWID;
        CREATE TABLE istekler (
            anahtar TEXT NOT NULL,
            pencere INTEGER NOT NULL,
            sayi INTEGER NOT NULL,
            PRIMARY KEY (anahtar, pencere)
        ) WITHOUT ROWID;',
        // 2: arkadaş kodu, arkadaşlık, hayalet, olaylar
        'ALTER TABLE oyuncular ADD COLUMN arkadas_kodu TEXT;
        CREATE UNIQUE INDEX ix_oyuncu_kod ON oyuncular(arkadas_kodu);
        CREATE TABLE arkadasliklar (
            gonderen_id INTEGER NOT NULL REFERENCES oyuncular(id) ON DELETE CASCADE,
            alici_id INTEGER NOT NULL REFERENCES oyuncular(id) ON DELETE CASCADE,
            durum TEXT NOT NULL,
            zaman INTEGER NOT NULL,
            PRIMARY KEY (gonderen_id, alici_id)
        ) WITHOUT ROWID;
        CREATE INDEX ix_ark_alici ON arkadasliklar(alici_id, durum);
        CREATE TABLE hayaletler (
            oyuncu_id INTEGER NOT NULL REFERENCES oyuncular(id) ON DELETE CASCADE,
            bolum INTEGER NOT NULL,
            sure_ms INTEGER NOT NULL,
            veri BLOB NOT NULL,
            zaman INTEGER NOT NULL,
            PRIMARY KEY (oyuncu_id, bolum)
        ) WITHOUT ROWID;
        CREATE TABLE olaylar (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            alici_id INTEGER NOT NULL REFERENCES oyuncular(id) ON DELETE CASCADE,
            tur TEXT NOT NULL,
            kaynak_id INTEGER NOT NULL REFERENCES oyuncular(id) ON DELETE CASCADE,
            bolum INTEGER NOT NULL,
            sure_ms INTEGER NOT NULL,
            zaman INTEGER NOT NULL
        );
        CREATE INDEX ix_olay_alici ON olaylar(alici_id, zaman DESC);',
    ];
    $sürüm = (int)$pdo->query('PRAGMA user_version')->fetchColumn();
    for ($i = $sürüm; $i < count($göçler); $i++) {
        $pdo->exec('BEGIN IMMEDIATE');
        try {
            // Yarışta başka süreç göçü yapmış olabilir
            if ((int)$pdo->query('PRAGMA user_version')->fetchColumn() > $i) { $pdo->exec('COMMIT'); continue; }
            $pdo->exec($göçler[$i]);
            if ($i === 1) { // mevcut oyunculara arkadaş kodu ata
                require_once __DIR__ . '/arkadas.php';
                $ids = $pdo->query('SELECT id FROM oyuncular WHERE arkadas_kodu IS NULL')->fetchAll(PDO::FETCH_COLUMN);
                $up = $pdo->prepare('UPDATE oyuncular SET arkadas_kodu = ? WHERE id = ?');
                foreach ($ids as $id) $up->execute([kod_uret($pdo), $id]);
            }
            $pdo->exec('PRAGMA user_version = ' . ($i + 1));
            $pdo->exec('COMMIT');
        } catch (Throwable $e) {
            $pdo->exec('ROLLBACK');
            throw $e;
        }
    }
}
