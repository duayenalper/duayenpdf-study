# Paket 14 — cihaz ve gerçek PDF kabulü

## Önceki bulut kanıtı (30.11.2026, 6ee36c8)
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

### Kayıt koruma ve geri yükleme senaryosu

1. Sentetik `public/examples/metin.pdf` dosyasını Kitaplık’a ekle. PDF’nin ikinci sayfasında yer imi ve çizim bırak. Kitaplıktan deneme hazırlarken ilk soruya test için A anahtarını gir. Denemede B’yi işaretle, bir çözüm çizgisi kaydet ve oturumu yarım bırak. Bir fasikülde de yarım ilerleme ve bir odak oturumu oluştur.
2. Safari’de ve ana ekrana eklenen uygulamada ilk çevrimiçi açılışı ayrı tamamla. Her test profilinde uçak modunu aç, Wi‑Fi’ın kapalı olduğunu doğrula ve uygulamayı kapatıp yeniden aç. Kitap, okuma konumu, yer imi, yarım deneme, cevap ve çizimlerin korunduğunu kontrol et. Türkçe OCR önceden hazırsa Dosyalar’daki `public/examples/tarama.pdf` ile tekrar dene.
3. Kaynak profilde **Profil → Verilerim → Tek tıkla yedekle** ile JSON’u, **Kitaplığı taşı → Arşivi indir** ile `.duayenlib` dosyasını Dosyalar’a kaydet. Hedefte boş bir Kitaplık ve temiz kişisel profil kullan. Safari ile ana ekran uygulaması aynı veriyi gösteriyorsa ikinci bir cihaz kullan. Her dosyayı iki kez yükle.
4. Hedefi kapatıp aç. İkinci sayfadaki yer imini ve çizimi, yarım denemedeki soru, cevap ve çizimi, fasikül konumunu ve odak kaydını karşılaştır. Kitap ve oturum sayıları kaynakla aynı olmalı. Yarım denemeyi tamamlayıp sonucu yeniden aç ve Defterim’de yanlışın tek kayda girdiğini kontrol et.

Sentetik dosyalarla çalış. Sonucu Safari, ana ekran uygulaması ve dosya aktarımı için ayrı kaydet.

### `7ad448d` üretim derlemesiyle hazırlık kontrolü

- Mobil ve masaüstü Chromium’da Kitaplık arşivi özgün PDF’yi, ikinci sayfadaki konumu, yer imini ve çizimi iki aktarım sonrasında eksiksiz döndürdü. Bağımsız profillerle plan, rapor, ZIP ve kişisel yedek aktarımı da geçti.
- Chromium regresyonunda 415 geçti, 10 kaldı ve mevcut bir vaka atlandı. Kalan vakaların tamamı `271f218` CI sonucuyla proje, dosya ve test adı düzeyinde eşleşti. Başarısız dosyalar `consistency`, `learning-filters`, `revision`, `tonal-surfaces` ve `ui-unify-step05`.
- Linux Playwright WebKit, Kitaplık’a PDF eklerken IndexedDB’den `UnknownError: Error preparing Blob/File data to be stored in object store` döndürdü. Aynı koşucuda, uygulamanın kayıt kodunu çağırmadan ayrı bir IndexedDB deposuna dosya dilimini ve bellekten oluşturulan Blob’u doğrudan yazmak da aynı hatayı verdi. Fiziksel Safari arşiv kabulü açık.

## Mac M1 son kabul turu (30.11.2026)

- Xcode 26.3 (17C529), kullanılabilir iOS simulator çalışma zamanları 18.3.1 / 18.4 / 18.6 / 26.2. Ayrı iPhone 13 / iOS 26.2 test simülatörü kullanıldı. `devicectl` fiziksel cihaz listelemedi. Safari yerel üretim derlemesi açıldı; özgün PDF sistem paylaşımı üzerinden Dosyalar’a kaydedilip Safari’de uygulamaya aktarıldı. Dört soru, görsel önizleme, açılıp kapanan yazılım klavyesi, optik cevap ve Safari’nin dikey alt menüsü görüldü. Ana ekrana eklenen bağımsız PWA açıldı; yatay/dikey ana arayüz, çentik ve alt menü, Türkçe OCR paketi kurulumu ve yerel HTTP kaynağı kesilip PWA süreci kapatıldıktan sonra soğuk açılış doğrulandı. Bu test uçak modu değildir. PWA yerel kaynak kesintisinde Dosyalar’dan metin ve tarama PDF’leri aldı; Türkçe OCR iki soru buldu. PWA optik C seçimi arka plan dönüşünde ve süreç sonlandırılıp yeniden açıldığında, Safari’nin ayrı oturumundaki B seçimi Safari yeniden başlatıldığında ve yerel bağlantı geri geldiğinde korundu. Yatay Safari’de tarayıcı çubukları açıkken soru görüntüsü optiğin altında kalıyordu; kısa ekranda başlık ve deneme araçları birleştirildi. Düzeltilmiş soru ve optik aynı ekranda görüldü. XCUITest, Safari’de özgün örneğin işlem alanına dokunup sürükleyerek görünür kırmızı kalem çizgisi üretti. Kalem çizgisinin yeniden yüklemeyle korunması ayrıca macOS Playwright WebKit ve Chromium’da doğrulandı. Fiziksel cihaz ve fiziksel ekran kilidi kabulü açık.
- Üretim derlemesi ve TypeScript başarılı; Playwright: 80/80 (76 Chromium mobil/masaüstü regresyonu ve 4 WebKit kontrolü). Özgün çevrimdışı OCR/kalem/optik ve bağımsız profiller de sınandı. Koç notunun ani yenilemede kaybolması için aynı sekmeye ait kurtarma kaydı eklendi; çakışan başka sekmenin kalıcı verisi üzerine yazılmaz.
- Playwright WebKit 18.4, uygulamasız kontrol (darwin/arm64): gerçek yerel dosya 23.708 bayt. Sunucu soketi kesildiğinde Blob ve FileReader 23.708 baytı okudu ve minimal Service Worker sayfayı yeniden açtı. Aynı koşucuda `setOffline(true)` ile iki okuma da `NotReadableError`, yeniden yükleme `WebKit encountered an internal error` verdi. Önceki Linux CI uygulama tanısı da yeniden yüklemede aynı hatayı vermişti. Bu, sorunun uygulama kodu olmadan emülasyonla tetiklendiğini gösterir; fiziksel iPhone ağ davranışı kanıtı değildir.
- Üretim derlemesi, WebKit ve uygulama kaynağı erişilemezken: Service Worker kontrolü ve 198 önbellek girdisi; yeni sekmeden açılış, yerel tarama PDF'si, Türkçe OCR, optik işaretleme ve IndexedDB kaydı; kesinti içinde yeniden yükleme ve bağlantı dönüşünde cevap korundu. Gerçek dosyalarla üç profilde program, rapor, ZIP ve JSON yedek aktarımı, tekrar/eski/geçersiz plan ve yeniden yükleme başarılı. Paylaşım ve iptal için Web Share taklidi kullanılır; iOS Dosyalar/AirDrop yerine geçmez. Ayrıca geçersiz ZIP ve aynı ZIP’i iki kez açma mevcut deneme kaydını değiştirmedi.
- ÖSYM 2024 TYT 43 sayfa / 125 soru ve AYT 49 sayfa / 166 soru; tüm 291 anahtar önerisi bağımsız Poppler sözcük koordinatlarıyla eşleşti. TYT s. 3/13/22/41 ile AYT s. 3/25/31/47 kaynakla görsel karşılaştırıldı; ortak kök ve matematik grafiği görüldü. Açma + tespit / hazırlama: TYT 5,21 / 5,41 sn; AYT 5,59 / 4,83 sn. Öğrenciye ait dosyalar veya telifli örnekler depoya eklenmedi. Bazı son soru kırpmalarına altbilgi giriyordu; ÖSYM şablonu ve konumlu altbilgi metni birlikte saptandığında alt sınır kısaltıldı. Her sayfa ve tüm soruların görsel kabulü yapılmadı.
- Ölçek (açma + tespit / hazırlama, tek Mac ölçümü): Chromium 100 sayfa/400 soru 5,20 / 12,67 sn, 200 sayfa/800 soru 8,13 / 24,89 sn; WebKit 100 sayfa 8,84 / 10,39 sn, 200 sayfa 12,33 / 20,33 sn. Dördünde de kaydedilmiş cevap yeniden yüklemede korundu, süreç çökmedi. En yüksek 50 ms zamanlayıcı gecikmesi hazırlamada Chromium 579/889 ms, WebKit 183/479 ms. Chromium JS heap örneği 100 sayfada hazırlama sonunda 12 MiB, 200 sayfada 21 MiB; tarayıcı toplamı, tuval/GPU belleği veya iPhone tepe belleği değildir.

Ayrı ölçüm turunda PDF.js işçisinin belgeyi açtığını bildirdiği ana kadar süre ve ardından çizim + tespit ölçüldü (sırasıyla): Chromium TYT 0,19 / 3,32 sn, AYT 0,15 / 3,81 sn, 100 sayfa 0,15 / 3,24 sn, 200 sayfa 0,13 / 6,33 sn; WebKit 100 sayfa 0,23 / 3,71 sn, 200 sayfa 0,25 / 6,77 sn. Bu tur, yukarıdaki hazırlama sürelerinin toplandığı turdan ayrıdır.

### Yeni çevrimdışı ve görsel kontroller

- Üretim önizlemesi açıkken `BROWSER_ENGINE=webkit node scripts/origin-outage.mjs` ve `BROWSER_ENGINE=webkit TRANSFER_MODE=origin-outage node scripts/device-transfer.mjs`.
- `node scripts/webkit-control.mjs` iki kipi uygulamasız örnekte karşılaştırır; emülasyon hatası çıktığı sürece tanı sıfır olmayan kodla biter. Eski `scripts/webkit-offline.mjs` ve dış HTTP engelli WebKit dosya tanısı korunur. Üretim kaynağını kesen iki WebKit testi ve uygulamasız kaynak kesintisi kontrolü mevcut CI’daki `npm test` tarafından çalıştırılır.
- `PDF_SAMPLE_DIR=/tmp/duayen-crops PDF_SAMPLE_PAGES=31 node scripts/pdf-acceptance.mjs /path/to/ayt.pdf 166 166 49 0`: ilk/orta/son soru sayfaları, belirtilen ek sayfa ve varsa ilk ortak-kök sayfasından kırpmalar yerelde çıkarılır. Poppler sözcük koordinatları, filigranın böldüğü satırlardan bağımsız olarak cevap önerileriyle karşılaştırılır.
- `BROWSER_ENGINE=webkit node scripts/pdf-acceptance.mjs /tmp/scale.pdf 800` WebKit motoru için aynı ölçek akışını çalıştırır. Ölçümlerde açılış/tespit birlikte raporlanır; zamanlayıcı gecikmesi akıcılığın yaklaşık göstergesidir.
