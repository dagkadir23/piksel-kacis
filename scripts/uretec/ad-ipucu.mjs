// Bölüm adları (6 dünya × 25) ve ipuçları. Dizin = bölümün dünya içindeki sırası - 1 (0..24).
export const DUNYA_ADI = ['Yeşil Ovalar', 'Arı Vadisi', 'Kutu Kanyonu', 'Mekanik Kale', 'Dikenli Zirveler', 'Piksel Diyarı'];

export const ADLAR = [
  // Dünya 1: tırtıl + platform (1-5 demo)
  ['İlk Adımlar', 'Tırtıl Tepesi', 'Arı Vadisi', 'Silahlı Kaçış', 'Büyük Kovalamaca', 'Çimen Yolu', 'Papatya Düzlüğü', 'Mantar Bahçesi', 'Sincap Patikası', 'Ova Firarı',
    'Dere Kenarı', 'Kozalak Tepesi', 'Yaprak Köprüsü', 'Çiğ Damlası', 'Tırtıl Baskını', 'Kurbağa Gölü', 'Sarı Çiçekler', 'Hışırtılı Orman', 'Kırlangıç Yolu', 'Boz Ayı Kovalar',
    'Kuzey Çayırı', 'Eski Değirmen', 'Meşe Gölgesi', 'Rüzgârlı Yamaç', 'Ovanın Kapısı'],
  // Dünya 2: arı + hareketli platform
  ['Bal Peteği', 'Vızıltı Yolu', 'Çiçek Tozu', 'Sallanan Köprü', 'Arı Sürüsü', 'Kovan Merdiveni', 'Nektar Nehri', 'Kaygan Taşlar', 'Kanat Sesi', 'Kraliçe Takibi',
    'Salınan Teraslar', 'Gün Doğumu Vadisi', 'Petek Labirenti', 'Zümrüt Dere', 'Tatlı Kaçış', 'Yüzen Adalar', 'Taş Basamaklar', 'Havada Asılı', 'Vadinin Uğultusu', 'Bal Yağmuru',
    'Göç Yolu', 'Rüzgâr Gülü', 'Yüksek Çayır', 'Vadi Çıkışı', 'Kraliçenin Sarayı'],
  // Dünya 3: silah + kutu + sinek
  ['Kanyon Girişi', 'Kutu Yığını', 'Sinek Çukuru', 'Barut Kokusu', 'Taş Ocağı', 'Nişancı Yolu', 'Kırık Sandıklar', 'Sinek Avı', 'Mermi Yağmuru', 'Kanyon Firarı',
    'Gri Kayalık', 'Tahta Duvarlar', 'Çatlak Duvar', 'Yankı Geçidi', 'Toz Bulutu', 'Silahşörler', 'Dar Geçit', 'Kutu Kalesi', 'Uğultulu Mağara', 'Kaya Sürüşü',
    'Cephanelik', 'Bakır Vadi', 'Sinek Sürüsü', 'Kanyonun Kalbi', 'Büyük Patlama'],
  // Dünya 4: buton-kapı bulmacası + süre
  ['Kale Kapısı', 'Basınçlı Düğme', 'Çark Odası', 'Saatli Koridor', 'Çarkların Peşinde', 'Paslı Dişliler', 'Zamana Karşı', 'Kilitli Geçit', 'Kurşun Kapılar', 'Alarm Çalıyor',
    'Buhar Odası', 'Pas ve Pirinç', 'Mühürlü Salon', 'Son Saniye', 'Demir Kovalamaca', 'Kule Mahzeni', 'Düğme Labirenti', 'Sessiz Şalter', 'Geri Sayım', 'Kalenin Bekçisi',
    'Zincirli Koridor', 'Çelik Kapılar', 'Saat Kulesi', 'Tik Tak', 'Kalenin Kalbi'],
  // Dünya 5: faller + yay + diken
  ['Zirve Eteği', 'Çöken Kayalar', 'Yaylı Basamaklar', 'Diken Bahçesi', 'Çığ Düşüyor', 'Kırılgan Yol', 'Yaylar Diyarı', 'Buzlu Sırt', 'Sivri Taşlar', 'Uçurum Koşusu',
    'Düşen Basamaklar', 'Rüzgâr Çığlığı', 'Diken Yağmuru', 'Gökyüzü Adımları', 'Yamaçtan Kaçış', 'Kar Fırtınası', 'Çatlayan Buzlar', 'Sıçrama Tahtası', 'Sarp Kayalık', 'Dağ Kovalar',
    'Tehlikeli Sırt', 'Bulut Üstü', 'Son Tırmanış', 'Zirve Eşiği', 'Dikenli Zirve'],
  // Dünya 6: hepsinin karışımı
  ['Büyük Yolculuk', 'Dört Mevsim', 'Karışık Rüya', 'Işık Kapısı', 'Gölge Kovalar', 'Gece Yürüyüşü', 'Yıldız Tozu', 'Aynalı Salon', 'Kayıp Şehir', 'Karanlık Koşu',
    'Eski Harabe', 'Zamanın Ötesi', 'Ters Rüzgâr', 'Sınırın Ucu', 'Son Kovalamaca', 'Efsane Yolu', 'Kaçışın Sırrı', 'Kıyamet Köprüsü', 'Altın Çağ', 'Yıkık Kule',
    'Son Eşik', 'Parlayan Kapı', 'Kader Çizgisi', 'Zirvenin Ötesi', 'Zıpzıp Macera'],
];

// Genel dünya ipuçları (kalıp bazlı ipuçları üreticide)
export const DUNYA_IPUCU = [
  ['Tırtılın üstüne zıpla!', 'Altınları takip et, yolu gösterirler.', 'Boşluktan önce hızlan, sonra zıpla.', 'Havada bir kez daha zıplayabilirsin.'],
  ['Arıları ateşle ya da altlarından geç.', 'Hareketli platforma güvenle bin.', 'Platform kenara gelince atla!', 'Arının hızına göre zamanla.'],
  ['Kutuları vur, içinden altın çıkar.', 'Sinekler dikey uçar, ritmini bul.', 'Ateş et, ama önce etrafına bak.', 'Duvarı kır ya da üstünden aş.'],
  ['Butona bas, süre dolmadan kapıdan geç!', 'Süre azalıyor, durma!', 'Engelleri en kısa yoldan aş.', 'Kapı kapanmadan geç!'],
  ['Düşen platformda durma!', 'Yaya bas, çok yüksel!', 'Dikenlerin üstünden zıpla.', 'Zemin çöküyor, koşmaya devam!'],
  ['Öğrendiğin her şeyi kullan!', 'Final yaklaşıyor, dikkatli ol.', 'Her tehlike bir yol gösterir.', 'Sakin kal ve ritmi yakala.'],
];
