<?php
declare(strict_types=1);

/** Türkçe duyarlı küçük harf: İ→i, I→ı. */
function tr_kucuk(string $s): string
{
    $s = strtr($s, ['İ' => 'i', 'I' => 'ı']);
    return mb_strtolower($s, 'UTF-8');
}

/** Benzersizlik anahtarı: Türkçe küçük harf + ı→i (I/İ/i/ı aynı sayılır). */
function ad_anahtari(string $ad): string
{
    return strtr(tr_kucuk($ad), ['ı' => 'i']);
}

/** Küfür denetimi için normalleştirme: aksan/leet/ayraç temizliği, tekrar harfleri sadeleştirme. */
function kufur_normalle(string $s): string
{
    $s = tr_kucuk($s);
    $s = strtr($s, ['ç' => 'c', 'ğ' => 'g', 'ı' => 'i', 'ö' => 'o', 'ş' => 's', 'ü' => 'u', 'â' => 'a', 'î' => 'i', 'û' => 'u']);
    $s = strtr($s, ['0' => 'o', '1' => 'i', '3' => 'e', '4' => 'a', '5' => 's', '7' => 't', '8' => 'b', '@' => 'a', '$' => 's', '!' => 'i', '|' => 'i', '€' => 'e']);
    return $s;
}

function kufur_var_mi(string $ad): bool
{
    $n = kufur_normalle($ad);
    // Parçalara ayrılmış (ayraçlı) kısa kelimeler için: _ , boşluk, rakam kalıntıları
    $parcalar = preg_split('/[^a-z]+/', $n, -1, PREG_SPLIT_NO_EMPTY) ?: [];
    $bitisik = preg_replace('/[^a-z]/', '', $n) ?? '';
    $sade = preg_replace('/(.)\1+/', '$1', $bitisik) ?? '';   // "siiiktir" -> "siktir"

    // Kısa/riskli ifadeler: yalnızca tam parça olarak
    $tam = ['amk', 'aq', 'amq', 'sik', 'sg', 'oc', 'pic', 'got', 'mal', 'fuck', 'fck', 'wtf', 'ass', 'dick', 'cock', 'cum', 'sex', 'xxx', 'sktr', 'orospu', 'yarrak', 'yarak', 'amcik', 'bok', 'gay', 'nazi'];
    foreach ($parcalar as $p) {
        if (in_array($p, $tam, true) || in_array(preg_replace('/(.)\1+/', '$1', $p), $tam, true)) return true;
    }
    // Uzun kökler: bitişik metinde alt dize olarak
    $kokler = [
        'siktir', 'sikik', 'sikis', 'sikim', 'sikeyim', 'sikerim', 'amcik', 'amina', 'aminakoy', 'amk', 'orospu', 'orospi', 'kahpe', 'pezevenk',
        'ibne', 'yavsak', 'gavat', 'surtuk', 'pic', 'pust', 'daşşak', 'dassak', 'taşşak', 'tassak', 'yarrak', 'yarak', 'gotveren', 'gotunu',
        'ananisik', 'ananiskm', 'anani', 'bacini', 'sikicem', 'sokarim', 'sokayim', 'mastur', 'pornо', 'porno', 'bokyemek', 'haysiyetsiz',
        'fuck', 'fuk', 'shit', 'bitch', 'bastard', 'asshole', 'dickhead', 'pussy', 'whore', 'slut', 'cunt', 'nigger', 'nigga', 'faggot', 'rapist',
        'hitler', 'bokluk', 'salak', 'gerizekali', 'aptal', 'mal', 'serefsiz', 'haysiyet', 'dalyarak', 'dalyarrak', 'sicmak', 'sicayim', 'ibine',
    ];
    // 'mal' ve 'aptal' gibi hafif sözcükler yanlış pozitif yaratır (normal, malik...): alt dize listesinden çıkar
    $hafif = ['mal', 'aptal', 'salak', 'gerizekali', 'haysiyet', 'pic', 'bokluk', 'fuk'];
    foreach ($kokler as $k) {
        if (in_array($k, $hafif, true)) continue;
        $kn = kufur_normalle($k);
        $ks = preg_replace('/(.)\1+/', '$1', $kn) ?? $kn;
        if ($kn !== '' && (str_contains($bitisik, $kn) || str_contains($sade, $ks))) return true;
    }
    return false;
}
