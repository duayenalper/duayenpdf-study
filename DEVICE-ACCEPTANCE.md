# Paket 14 — cihaz ve gerçek PDF kabulü

## Otomatik kanıt (30.11.2026)
Özgün test verileriyle, üretim önizlemesinde Chromium 390×844:
- 2024 TYT resmî kitapçığı, 43 sayfa / 5.439.411 bayt: 125 basılı soru (alternatif din/felsefe soruları dahil) ve 125 anahtar önerisi; önce 134 bölge. Tespit 4,80 sn, hazırlama 5,15 sn.
- 2024 AYT resmî kitapçığı, 49 sayfa / 4.390.291 bayt: 166 basılı soru (alternatif sorular dahil) ve 166 anahtar önerisi; önce 174 bölge. Tespit 5,35 sn, hazırlama 5,62 sn.
- İki anahtarın tüm harfleri, bağımsız Poppler `pdftotext -layout` çıktısındaki sütun ve numara sırasıyla eşleşti. Öneriler öğrenci doğrulamasından önce puanlanmaz. TYT’de açık soru aralığıyla belirtilen 3 ortak kök 6 soruya ayrı görsel olarak bağlandı; alternatif ders yönergeleri ortak kök sayılmadı. Her sayfanın görsel bölgesinin eksiksizliği insan tarafından doğrulanmış sayılmaz; ortak kökler ve sayfalar arası devamlar manuel kontrol gerektirebilir.
- 100 sayfa / 400 yapay farklı soru: 4,23 sn tespit, 8,09 sn hazırlama, optik cevap ve kalıcı deneme başarılı.
- Üç bağımsız tarayıcı profili arasında çevrimdışı program, aynı sürüm tekrar yükleme, rapor, ZIP ve yedek aktarımı başarılı. Sistem paylaşımının iki adımlı çağrısı taklit edildi; iOS paylaşım menüsü açıldığı anlamına gelmez.
- Kaynak kitapçıklar depoya eklenmez: [ÖSYM 2024 YKS kitapçıkları](https://www.osym.gov.tr/2024yks-tyt-ayt-ve-ydt-temel-soru-kitapciklari-ve-cevap-anahtarlari). Kullanıcının erişim hakkı olan yerel PDF'lerle yürütülür.

## Tekrar üretme
`npm ci && npm run build`, ayrı terminalde `npm run preview`.
- `node scripts/device-transfer.mjs` — Chromium bağımsız cihaz profilleri.
- `npx playwright install --with-deps webkit`; `BROWSER_ENGINE=webkit node scripts/device-transfer.mjs` — iPhone 13 viewport ve WebKit tarayıcı motoru. Linux WebKit, fiziksel iOS değildir.
- `python scripts/scale-fixture.py /tmp/scale.pdf --pages 100`; `node scripts/pdf-acceptance.mjs /tmp/scale.pdf 400`.
- `node scripts/pdf-acceptance.mjs /path/to/tyt.pdf 125 125 43 6` ve `node scripts/pdf-acceptance.mjs /path/to/ayt.pdf 166 166 49 0` (4. argüman cevap anahtarı fiziksel sayfası, 5. argüman çok parçalı soru sayısı; Poppler gerekir).

## Fiziksel kabul — henüz doğrulanmadı
iPhone 13 / Safari, ayrıca ana ekrana eklenmiş PWA; başka cihaz (Android/masaüstü).
- [ ] İlk yüklemeyi tamamla, uçak modunda yeniden aç; OCR hazırsa tarama PDF'sini çalıştır.
- [ ] Metin, çok sütun, görsel matematik, tarama ve ortak kök içeren kitapçıklarda soru bölgelerini ilk/orta/son sayfalarda gözle kontrol et; gerekirse öğretmen modunda düzelt.
- [ ] 100+ sayfalık dosyada tespit ve hazırlama süresini, tarayıcı yeniden yükleme/çökme durumunu, kullanılabilir depolamayı not et.
- [ ] Dikey/yatay ekranda optik, kalem, klavye, çentik ve alt menü; ekran kilidi ve uygulamadan ayrılıp dönüşte kayıtları kontrol et.
- [ ] Koç programını hazırla, ikinci dokunuşla iOS paylaşım menüsünü aç. Kaydet/iptal ve Dosyalar'a indirme akışlarını dene.
- [ ] Dosyalar/AirDrop veya kullanıcının tercih ettiği mesajlaşma uygulamasıyla plan, rapor, ZIP ve JSON yedeği ayrı cihaza taşı; doğru uzantı, önizleme, tekrar aktarım ve ilerleme korunmasını kontrol et.
- [ ] Safari ve ana ekran PWA'nın bağımsız depolama alanı olabileceğini göz önünde bulundur; gerçek dosya aktarımıyla verileri karşılaştır, depolama baskısı altında geri yükleme dene.

Cihaz/iOS sürümü, uygulama URL'si, dosya adı/boyutu, süreler, sonuç, ekran görüntüsü ve hata açıklamasını kaydet. Fiziksel test yapılmadan Paket 14 tamamen kapatılmaz, Paket 15'e geçilmez.

### WebKit otomasyon sınırı
Linux WebKit 18.4 koşucusunda emüle edilen çevrimdışı modda yerel dosyanın Blob API ve FileReader okumaları NotReadableError verdi; aynı dosyalar Chromium çevrimdışı aktarımında başarılı. WebKit çevrimdışı yeniden yükleme de internal error verdi. Gerçek dosya aktarımı dış HTTP engellenerek çevrimiçi tarayıcı kipinde ayrı tanı olarak sınanır; Chromium regresyonları yayın kapısıdır, fiziksel kabul açık olduğu için WebKit tanıları başarısız olsa da yayın yapılabilir. Bağımsız `webkit-offline.mjs` tanısı CI’da başarısız olursa yayın engellenmez ancak kabul açık kalır. Fiziksel iOS uçak modunda dosya okuma ve yeniden açma doğrulaması açık kalır.
