# Duayen PDF Study — Yol haritası

### TestFlight tasarım turu

- Flutter öğrenci akışı ve Rust cevap kontrolü. İmzalı yükleme ve fiziksel iPhone kabulü ayrıca doğrulanır. [Kontrol sırası](mobile/README.md)

### Müşteri açılışı ve mimari geçiş

- Flutter mobil hedefi iOS ve Android için ortak sekmeleri, yerel Rust puanlamasını ve çevrimdışı Study paketini derler. APK, AAB ve iOS için tek komutlu giriş vardır. [Flutter + Rust mobil](mobile/README.md)
- Fiziksel iPhone ve Android’de çevrimdışı açılış, dosya aktarımı ve sürüm yükseltme kabulü bekliyor. Kalan Study ekranlarının Flutter widget’larına ve uygun PDF işlerinin yerel Rust motoruna taşınması açık.
- Günün Beşi iki sekmede aynı kayıtlı oturumu açar. Oturumu açmak ikinci bir kayıt yazmaz.
- Kritik Playwright kabulü GitHub Pages dağıtımından önce çalışır. Tam regresyon ayrı işte raporlanır.
- [Flutter + Rust veri taşıma kabulü](docs/study-web/MIGRATION-ACCEPTANCE.md) mevcut web testlerini ve fiziksel cihazda tamamlanacak kontrolleri tanımlar.

### Kişisel yedek kapsamı

- Kaydedilmiş odak oturumları ve fasikül ilerlemesi, yarım test cevapları, son soru ve çizimler kişisel JSON’a eklenir.
- Eski dosya uyumu ve temiz profile tekrar aktarım `tests/course-focus-backup.spec.ts` ile sınanır.

### Ortak soru çözümü ve yanlış listesi

- Doğrudan PDF, Kitaplık, fasikül, plan ve tekrar girişleri ortak çözüm modülünü kullanır. Fasikül testleri ortak deneme özetinde açılır. Kitaplık ve doğrudan PDF, eminlik seçeneklerini ve üç yönlü kaydırmayı aynı çözüm ayarından alır.
- Deneme kontrolünde ve sonuçta işaretsiz sorular boş görünür. Defterim, tamamlanan girişimlerden mevcut yanlış, açık boş ve şüpheli doğru kurallarıyla türetilir.
- Deneme kontrolü ve sonuç özeti kompakt optiği paylaşır. Her satır kaydedilen şıkkı ve eminlik emojisini gösterir, dokununca ilgili soru açılır.
- Eski fasikül sonuçları ortak özette açılır. Karma kaynak ve yedek regresyonları Playwright ile sınanır. Fiziksel cihaz kabulü açık.

### Normal PDF hazırlığında motor karşılaştırması

- [x] Aynı sayfa aralığında PDF.js, Go ve Rust soru, kırpım, anahtar ve süre karşılaştırması.
- [x] PDF.js varsayılanı, seçili sonucun aktarımı ve Go/Rust cevapları için açık doğrulama.
- [ ] Gerçek kitapçık çeşitleri ve fiziksel iPhone üzerinde motor kapsamı ile performans ölçümü.

### Ayrı Study PDF motoru pilotu

- Rust ve Go yerel Worker seçimi, sayfa aralığı ve sondan cevap anahtarı taraması.
- Study kırpım önizlemesi ve mevcut çözme akışı.
- Doğrulanmamış cevaplar puanlama dışında. YDT dışındaki otomatik test bağlantısı ve ürün kabulü açık.


### İnceleme ve yanlış çıktısı · 14 Aralık 2026

- [x] Sıradaki soruya geçiş, yanlış sonucunu koruyan Anladım etiketi ve ayrı çıktı geçmişi.
- [x] Hata nedeni iki PDF düzeninde de görünür. Koç kartındaki sağ alt işlem, ilgili deneme kaydına bağlıdır.

### Kesintisiz inceleme · 14 Aralık 2026

- [x] Defterim ve denemede yatay dokunma hareketleri, otomatik ilerleme ve üç ikonlu işlem düğmesi. Seçili kayıtlar cihazda aynı biçimde saklanır.

### Deneme sonrası tekrar · 14 Aralık 2026

- [x] Deneme özetinde tek tekrar oturumu ve iki inceleme ekranında ortak üç düğmeli satır. Optik incelemeden üst okla özete dönülür. Kayıt biçimi değişmedi.

### Gelişim · 14 Aralık 2026

- [x] Ortak dönem seçimi, günlük dağılım, konudan tekrar başlatma ve aramayı koruyan çalışma geçmişi (src/Growth.tsx, src/growth.css).
- [x] Tekrar yanıtlarının özette çift sayılmasını önle ve kayıtlı veriyi değiştirmeden mobil ve masaüstü akışlarını sına (tests/growth.spec.ts).

### Mobil çalışma akışı · 14 Aralık 2026

- [x] Defterim’de tek ekranda soru inceleme, önceki ve sonraki soru, sabit işlem alanı.
- [x] Defterim ve deneme sonuçlarında ortak cevap cetveli, kaynağa göre tekil güncel sorular ve tarihli geçmiş.
- [x] Günlük görev listesi, açılabilir ayrıntılar, ödev ve video tamamlama işaretini geri alma.
- [ ] Gerçek cihazda uzun kaynak isimlerini ve büyük metin tercihini doğrula.

### Sade öğrenci arayüzü · 14 Aralık 2026

- [x] Bugün ekranında doğrudan başlama, Profil altında yedi bölüm, sade soru araçları.
- [x] Kişisel Kitaplık, tek çalışma seçimi, kullanıcı isterse anahtar kontrolü.
- [x] Defterim içinde üç grup, tarih ve kaynak filtreleri, hata nedeni, yerel PDF ve onaylı geçmiş.
- [x] Plan ve Gelişim görevlerinin ayrılması, tarih aralığına göre geçmiş ve tekrar önerileri.
- [ ] Fiziksel iPhone üzerinde çevrimdışı kullanım, iki parmakla yakınlaştırma ve Dosyalar’a kaydetme kabulü.

### Library entegrasyonu · 14 Aralık 2026

Study içinde orijinal örnek kitaplık, kişisel raf, PDF kataloğu, belge yönetimi, arşiv aktarımı, okuyucu, kalem, notlar, yer imleri ve Study sınav hazırlığı bağlandı. Çalışma kartları kapsam dışında. Konu anlatımı ve çözümlü soru modları önceki sürümdeki gibi kapalı. Bağımsız sitedeki veriler otomatik taşınmaz.

### V2 arayüzü · 14 Aralık 2026

İkinci geçişte ders gruplu Kitaplık demosu, kişisel kaynaklar, isteğe bağlı Odak, Plan altında videolar, Gelişim filtreleri ve açık tekrarlar uygulandı. Solve e-posta çağrısı ana akıştan çıkarıldı. En son değerlendirilebilir yanıtı emin ve doğru olan soruların eski hataları geçmişte incelenir. Yanıtsız ve atlanmış kayıtlar Güncel içindeki boşlara eklenmez. Eski sürümde boş olarak kaydedilen bir hareketin niyeti sonradan kesinleştirilemez.

Beş sekme, ilk kullanım, kaynaklar, tekrar incelemesi ve çıktı önizlemesi eklendi. Mevcut depolama ve yedek şemaları korunuyor. Geçmiş, mevcut arşiv bilgisini soru düzeyinde okur. Tarih için oturum bitişi kullanılır.
Sonraki teknik işler girişim bazında durum ve zaman kaydı, inceleme kararları, doğrulanmış PDF teslimi ve geri alma, kitap ve çözüm bağlantılarıdır. Paket 14 fiziksel cihaz kabulü açık kalır.

Sıra bağımlılıkları dikkate alınarak belirlenmiştir. İlk hazır tamamlanmamış satır bir sonraki geliştirme paketidir. Yeni gereksinimler kullanıcıyla netleştiğinde eklenir.

| Paket | Özellikler | Durum | Bağımlılık |
|---|---|---|---|
| 01 | A01 güven filtreleri, A02 Bugünün 5 Sorusu | Tamamlandı | Öğrenme geçmişi |
| 02 | A05 yedek geri yükleme, P04 günlük etkinlik, A04 günlük hedef | Tamamlandı | Deneme kimlikleri |
| 03 | P01 program, P02 dosya aktarımı, P03 öğrenci görevleri, P07 video | Tamamlandı | 02 |
| 04 | P05 haftalık öğrenci raporu, P06 koçta rapor açma | Tamamlandı | 02, 03 |
| 05 | P10 program revizyonları | Tamamlandı | 03, 04 |
| 06 | A07 önceki haftayı kopyalama, P08 hazır programlar | Tamamlandı | 03, 05 |
| 07 | A03 aralıklı tekrar | Tamamlandı | 01, 02 |
| 08 | A08 koçuma sor, A11 konu bazında zorlanma | Tamamlandı | 03, 04 |
| 09 | P09 konuya göre hoca/video önerileri | Tamamlandı | 03, 08 |
| 10 | Yedekleme ve veri kaybı sorunları | Tamamlandı | 02, 03, 08, 09 |
| 11 | Günlük etkinlik ve rapor tutarlılığı | Tamamlandı | 04, 10 |
| 12 | IndexedDB ve materyal depolama optimizasyonu | Tamamlandı | 10, 11 |
| 13 | Öğrenci ve koç arayüzlerini düzenleme | Tamamlandı | 10, 11 |
| 14 | Gerçek soru bankaları ve fiziksel telefon kabul testleri | Kısmi — otomatik ve simülatör kanıtı var; fiziksel kabul açık | 12, 13 |
| 15 | İlk kararlı ürün sürümü | Bekliyor | 14 |
| 16 | Material 3 Expressive görsel/akış (adım kuyruğu) | Devam — bkz. [M3E-PROGRESS.md](M3E-PROGRESS.md) | Kullanıcı kapsamı; 14’ü bloke etmez |

## Kabul ölçütleri — Paket 04
- Öğrenci seçili programın tarih aralığındaki etkinlik, farklı soru sayısı, doğru/yanlış/boş/anahtarsız cevap, süre, görev ilerlemesi ve video/genel tamamlanmalarını önizleyip paylaşır.
- Koç raporu çevrimdışı dosyadan doğrular, önizler, kaydeder; öğrenci/hafta/program kimliği ve sürümü görünür. Aynı rapor tekrar yüklenince çoğalmaz; farklı raporlar korunur.
- Rapor öğrenciye ait soru görseli, cevap harfi veya kişisel yedek içermez. Süre yalnızca kaydedilmiş aktif zamandır; video izleme doğrulanmış sayılmaz.
- Mevcut veriler korunur; rapor arşivi kişisel yedeğe dahil edilir; eski yedekler açılır.


## Paket kabul ölçütleri
- **05 / P10:** Eski/yeni sürümü önizle, eklenen/kaldırılan/değişen görevleri göster; aynı kalıcı görev ve soru kimliğindeki ilerlemeyi koru. Çakışma ve hatalı pakette mevcut kaydı değiştirme.
- **06 / A07, P08:** Önceki haftanın görevlerini yeni taslağa tarihleri kaydırarak kopyala; yeni program/görev kimlikleri oluştur, materyal soru kimliklerini koru. Hazır şablonlar düzenlenebilir yerel taslak olsun.
- **07 / A03:** Soru kimliğine bağlı hatırlama durumunu ve sonraki tarihi yerelde sakla; günlük tekrar ve mevcut geçmişle çakışmadan test et.
- **08 / A08, A11:** Sorulacak soruları kimlik ve konu ile yerelde işaretle; konu istatistikleri doğrulanabilir cevap ve güven verisinden türesin, eksik anahtar ayrı gösterilsin.
- **09 / P09:** Konu ile eşleşen düzenlenebilir video önerilerini yerelde göster; güvenli YouTube bağlantısı, çevrimdışı liste ve öğrencinin seçimine göre görev oluşturma.

## Paket 04 doğrulama
Üretim derlemesi ve iki bağımsız Chromium mobil profiliyle çevrimdışı PDF/video raporu aktarımı, tekrarlı/geçersiz dosya ve yeniden açma kontrolleri başarılı. Fiziksel telefon paylaşımı ayrı doğrulanmalıdır.

## Paket 05 doğrulama
Üretim derlemesi, çevrimdışı mobil sürüm önizleme, eklenen/kaldırılan görevler, hedef artışında ilerleme, sürüm çakışması, eski sürüm ve yeniden açma başarılı; PDF ve öğrenme regresyonu kontrol edildi.

## Paket 06 doğrulama
Üretim derlemesi, yıl/ay geçişi ve artık yıl tarih hesabı, yeni program/görev kimlikleri, materyal soru kimliklerinin korunması, önceki ilerlemenin aktarılmaması, üç şablonun doğrulanması ve çevrimdışı mobil taslak oluşturma/düzenleme/kopyalama/aktarım başarılı. PDF ve öğrenme regresyonları kontrol edildi.

## Paket 07 doğrulama
Üretim derlemesi, aralıklı tekrar aşamaları ve takvim günü geçişi, erken tekrarın sınırlanması, yanlışta sıfırlama, arşiv/anahtarsız filtre, çevrimdışı mobil tekrar ve yeniden açma/ertesi gün vadesi, mevcut PDF ve öğrenme regresyonları doğrulandı.

## Paket 08 doğrulama
Üretim derlemesi, farklı soru/son sonuç sayımı, anahtarsız ve güven etiketleri, çevrimdışı işaretleme/not/çözme/yeniden açma, metin listesi, bağımsız cihaz profilinde yedek geri yükleme, mevcut PDF/öğrenme regresyonları kontrol edildi.

## Paket 09 doğrulama
Üretim derlemesi, güvenli YouTube bağlantısı ve konu eşleştirmesi, çevrimdışı mobil kütüphane/koç videosu kopyalama/düzenleme, kişisel görev oluşturma/tekrar engeli, tamamlanma ve bağımsız program, yedek geri yükleme, PDF/öğrenme regresyonları başarılı. Video içeriklerinin canlı erişimi veya niteliği otomatik doğrulanmaz.

## Stabilizasyon kabul ölçütleri
- **10:** Boş cevap anahtarı içeren eski/yeni kişisel yedekler açılmalı; dışa aktarım doğrulanmalı. İki eski sekmede bağımsız program ve denemeler saklanmalı; aynı kayıt çakışması açıkça bildirilmeli; geri yükleme en güncel cihaz verisiyle atomik olmalı.
- **11:** Önceki günün cevap istatistikleri sonradan değişmemeli; haftalık dönem ve güncel görev durumları ayrılmalı.
- **12:** Soru görselleri tekrar saklanmadan kullanılmalı; büyük PDF işleme ve etkinlik yazımları ölçülmeli, mevcut veriler korunmalı.
- **13:** Ana öğrenci akışları kısa navigasyonda erişilebilir; koç/öğrenci iş akışları ayrılmalı.
- **14:** Fiziksel iPhone/Safari ve farklı gerçek soru bankalarıyla kabul, depolama ve paylaşım sınamaları.
- **15:** Kritik bulgular kapanmış, test ve yayın doğrulanmış kararlı ürün sürümü.

## Paket 10 doğrulama
Eski boş cevap anahtarı yedeğinin açılması, uygulamadan alınan yeni yedeğin bağımsız profilde geri yüklenmesi, iki sekmede bağımsız program/deneme saklama ve tutarlı dışa aktarım, aynı kayıt çakışması ve eski sekmeden atomik geri yükleme test edildi. İlk CI denetiminde yakalanan ani yenileme gerilemesi sekmeye özgü kurtarma günlüğüyle giderildi; özgün OCR/kalem/optik devam senaryosu yeniden test edildi. Altı PDF/OCR/optik/öğrenme/tasarım regresyon betiği ve üretim derlemesi başarılı. Safari/fiziksel telefon ve eski sürümü açık tutan sekmeler ayrı doğrulanmalıdır.

## Durum
İlk dokuz özellik paketi ve stabilizasyonun ilk dört paketi tamamlandı. Sıradaki paket 14, gerçek soru bankaları ve fiziksel telefon kabul testleridir.

## Kullanıcı kapsamı — koç programında ödev + gömülü video (2026-12)
Koç haftalık `.duayenplan` içinde ödev (`general`) ve YouTube video (`video`) görevlerini paketler; öğrenci programı açınca ödevleri ve sitede gömülü videoyu görür. Öğrenci video ekleme kaldırıldı (yalnız izleme). Video görevinde yalnız YouTube linki yeterli; başlık/kanal oEmbed ile doldurulur, boş alan paylaşımı engellemez. Şema değişmedi; kanıt: `tests/videos.spec.ts`, `tests/program.spec.ts`, `tests/coach-video-cards.spec.ts`, `tests/coach-wizard.spec.ts`.

## Kullanıcı kapsamı — odak geçmişi + otomatik kronometre (2026-12)
Öğrenci Bugün’de Kronometre→Pomodoro sırası; uygulamaya girişte kronometre otomatik başlar. Kaydedilen seanslar gün/etiket/süre olarak “Çalışma kayıtların” listesinde görünür. Kanıt: `tests/focus-hero.spec.ts`, `tests/focus-float.spec.ts`, `tests/focusSessions.spec.ts`.

## Kullanıcı kapsamı — PDF soru/anahtar sıkılaştırma (2026-12)
Ardışık 1…n öncesi numaralı ön metin ve şıksız bölgeler soru sayılmaz; kırpma E şıkkı altına iner. Cevap anahtarı blokları, anahtar sayfasından önce taranan soru bloklarına sırayla bağlanır (üst üste iki anahtar → iki blok). Kanıt: `tests/pdfLayout.spec.ts`, `scripts/key-unit.mjs`.

## Kullanıcı kapsamı — KPSS çift seri cevap anahtarı (2026-12)
Aynı cevap anahtarı sayfasında GENEL YETENEK / GENEL KÜLTÜR ve çok sütun 1–20|21–40 ayıklanır. Cevaplar yalnız eşleşen test kimliği ve basılı soru numarasıyla uygulanır; test kimliği eksik/çelişkiliyse başka serinin cevabı sıraya göre atanmaz. Kanıt: `tests/pdfLayout.spec.ts` (GY/GK), `scripts/key-unit.mjs`.

## Kullanıcı kapsamı — PDF soru/anahtar ID eşleştirmesi (2026-12)
Tamamen tarayıcı içi PDF.js/Tesseract.js akışında; cevap anahtarı sayfaları ve kısmi test-sonu blokları ayrılır, per-test `answersMap`/`expectedCount`/sayfa kapsamı çıkarılır. Sütun gutter'ı `.42–.58` normalize bandında bulunur; soru kırpımları çapalar ve A–E blok doğrulamasıyla üretilir, basılı soru numarası yalnız metadata/eşleştirmede tutulur. Eşleştirme `(testId, questionNumber)` ile yapılır; kimlik belirsizse yanlış test cevabı kopyalanmaz. Eksik numaralar varsa yalnız ilgili sayfa aralığı Tesseract sparse-text kipinde tekrar taranır ve pas geçilen sorular raporlanır. Veri/yedek şeması ve çevrimdışı mimari değişmez. Kanıt: `tests/pdfLayout.spec.ts`, `scripts/key-unit.mjs`, `npm run build`; fiziksel iPhone kabulü Paket 14 kontrol listesinden ayrıdır.

## Kullanıcı kapsamı — PDF soru algılama regresyonu (2026-12)
Numaralı alt maddelerin soru bölgesini reddetmesi, OCR şıklarının okunamamasında soru silinmesi, üç basamaklı numaraların ve aynı satırdaki şıkların kaybı düzeltildi; tek sütun ve ortak kök eşleşmesi korundu. Metin/görsel karışık PDF'lerde şıksız çapa için sayfanın görsel/vektör içeriği veya soru işareti değerlendirilir. Ölçeklenen PDF metin genişliği gutter analizine doğru aktarılır. Veri/yedek şeması değişmedi. `scripts/pdf-detection-unit.mjs` ile sentetik 120 ve 225 soruluk PDF'lerde sayfa ve sıra bazında tam sayım doğrulandı; kullanıcının gerçek dosyaları ve fiziksel cihaz ayrıca doğrulanmalıdır.

## Kullanıcı kapsamı — anahtar kümesi kopyalama yasağı (2026-12)
Dikey mesafeli cevap kümeleri ayrı tutulur; ilk küme cevapları ikinci 1…n bloğa kopyalanmaz. Soru numarası 1’e dönünce önceki konu etiketi taşınmaz; blok adı eşlenen anahtar kümesinden gelir. Kanıt: `scripts/key-unit.mjs` (no answer copy), `tests/pdfLayout.spec.ts`.

## Kullanıcı kapsamı — sabit soru yüzeyi + siyah kalem (2026-12)
Çözüm ekranı kaydırılmaz; soru görseli alana sığar, Kaydır modu kaldırıldı. Kalem varsayılan rengi siyah. Kanıt: smoke polyline + exam UI.

## Kullanıcı kapsamı — deneme chrome + eminlik (2026-12)
Üst bar tek satır (geri, kalem, silgi, geri al, +/−, sayaç, ayar); sınav adı yok. Denemede Koçuma sor yok; yanlış incelemede kalır. Soru+işlem alanı tek çizim yüzeyi. Eminlik A–E/Boş işaretinde yalnız üç seçenekle sorulur. Kanıt: student/design/learning smoke + acceptance.

## Kullanıcı kapsamı — öğrenci deneme hazırlığı (2026-12)
Soru başı süre (varsayılan 70 sn); toplam = soru × saniye. Algılanan anahtarlar otomatik uygulanır; “önerileri doğrula” yok. Öğrenci tek ekranda geri bildirim, sayfa aralığı, süre ve soru sayısını görür; anahtar/önizleme/edit yok. Mobil görünüm sadeleştirildi: geri bildirim seçimi kısaltıldı, sayfa aralığı ve süre yan yana alındı, soru sayısı/tahmini süre/başlatma kompakt karta toplandı. 390×844 Chromium görünümünde hazırlık içeriği tek ekrana sığıyor; hazırlık sırasında yüzen kronometre gizli. Kanıt: key/design/learning smoke; 390×844 Chromium UI kontrolü.

## Kullanıcı kapsamı — kaydırmalı optik ve soru kırpma (2026-12)
Şık veya boş işaretinden sonra eminlik/boş bırakma gerekçesi, üç yönlü emoji+etiket ipuçlarıyla optikte gösterilir; optiği ya da etkin kaydırma modunda soru yüzeyini sürüklemek sınıflandırmayı kaydedip soruyu değiştirir. Boş soruda bir dakika sonra ipucu belirir. “İşlem alanı” etiketi kaldırıldı. PDF'de sıra numarası cevap anahtarı eşleştirmesi için tutulur, soru görselinden numara ve asılı boşluk kırpılır. IndexedDB ve yedek şeması değişmedi. Kanıt: `tests/swipe-optic.spec.ts`, `tests/pdfLayout.spec.ts`; tarayıcı kabulü bu değişiklikle doğrulanacaktır.

## Paket 11 doğrulama
Günlük cevap/güven anlık görüntüleri, ertesi gün yeni seçim/temizleme ve önceki günün korunması, geç görev durumu, rapor şema 1/2 doğrulaması ve çevrimdışı mobil dönem/güncel rapor paylaşımı test edildi. Eski tarihli kayıtlar mevcut değerle taşınır; önceki sürümce kaybedilmiş geçmiş cevaplar yeniden üretilemez.

## Paket 12 doğrulama
Gerçek v1→v2 geçişi, materyal/görsel tekilleştirme, eski sekme engeli, ayrı profilde yedek geri yükleme, iki sekmenin bağımsız kayıtları, yalnız hedef deneme/dizin yazımı ve 40 sayfa/160 soru testi başarılı. Aynı iki denemede JSON depo değerleri %49,1 azaldı; cevap yazımı 4.206.289 bayttan 774 bayta indi. PDF hazırlığı yeni sürümde 4,26 sn; eski sürüm aynı sentetik dosyada 30 sn içinde tamamlayamadı. Bunlar bulut Chromium ölçümleridir; fiziksel telefon/Safari ölçek testi Paket 14 kapsamındadır.

## Paket 13 doğrulama
Öğrenci için Bugün, Program, Çöz, Gelişim, Profil; koç için Programlar, Raporlar, Profil menüsü ayrıldı. Bugün ekranında PDF/ZIP, görev özeti, günlük hedef ve aralıklı tekrar; tam görevler ve öğrenci raporu Program sekmesinde. Gelişim altında öğrenme, konu analizi, koçuma sor ve videolar; deneme geçmişi Çöz sekmesinde. Koç materyal hazırlığı ayrı akışta aynı PDF/ZIP motorunu kullanır. 320/390/1280 px Chromium çevrimdışı gezinme ve materyal kaydetme, optik ekran dönüşü ve arşiv regresyonu doğrulandı. 390×844 boş Bugün ekranı 1479 px, PDF kartı 293–474 px aralığında; önceki analizde 3775 px ana ekran, PDF kartı 1341 px başlangıcındaydı. Veri ve yedek şeması değişmedi. Fiziksel iPhone/Safari kabulü Paket 14 kapsamındadır.

## Paket 14 doğrulama
Gerçek TYT/AYT kitapçıklarında yönerge ve iç numaralama ayıklaması, ders kapsamlı sütun anahtarı, büyük sayfa tuval sınırı, işlem ilerlemesi ve iOS paylaşım hazırlığı geliştirildi. TYT’de 3 ortak kök 6 soruya eklendi; 125/166 soru ve tüm anahtar önerileri bağımsız Poppler çıktısıyla eşleşti; 100 sayfa/400 soru hazırlığı ve üç bağımsız Chromium profilinde aktarım başarılı. WebKit otomasyonu CI akışında; Linux çevrimdışı modunda yerel dosya okuma ve yeniden yükleme hatası görüldüğü için dosya aktarımı ve çevrimdışı tanı ayrı sınanır; çevrimdışı kabul açık. Fiziksel cihaz kabulü ve görsel kırpma örneklemesi açık; [DEVICE-ACCEPTANCE.md](DEVICE-ACCEPTANCE.md).


Son kabul turu: bağlantısı kesilen üretim kaynağıyla WebKit çevrimdışı soğuk açılış, tarama OCR, IndexedDB ve ayrı profillerde dosya aktarımı otomatik sınanır. Eski emülasyon tanısı korunur. ÖSYM kitapçık altbilgisi ve ani yenilemede kaybolabilen koç notu düzeltildi. Fiziksel iPhone, cihazlar arası AirDrop ve donanım bellek sınırı doğrulanmadan 14 tamamlanmaz; 15 bekler.

## Kullanıcı kapsamı — denemede soru metni seçimini kapatma (2026-12)
Deneme soru yüzeyinde tarayıcı metin seçimi, iOS dokunma bağlam menüsü ve görsel sürükleme kapalıdır; kalem çizimi ve yönlü soru kaydırma korunur. Kanıt: `tests/swipe-optic.spec.ts` seçim stili ve çizim girdisi kontrolü.


## Kullanıcı kapsamı — gerçek PDF regresyonu (2026-12-10)
120 soruluk KPSS ve 74 sayfalık 225 soruluk tarama kitapçığı ile lokal PDF.js/Poppler karşılaştırması: bozuk gömülü sayı glifleri, noktalaması eksik seçenekler, çelişen başlıklar, sıfırlanan anahtar serileri ve sayfa/soru indeks karışıklığı düzeltildi. Dört/beş şık kanıtı olmadan otomatik soru oluşturulmaz. Belirsiz cevap puanlanmaz. `scripts/real-pdf-regression.mjs` gerçek dosya yolunu dışarıdan alır (kitapçıklar depoya eklenmez); Chromium mobil görünümde çevrimdışı soru numarası, tüm cevap harfleri ve kırpım sayıları bağımsız Poppler ile doğrulanır. Fiziksel cihaz kabulü ve tüm kırpımların görsel denetimi ayrıca açıktır.


### Uzun YDT kitapçığı regresyonu (2026-12-10)
240 fiziksel sayfa; 42 test (41 × 24 + 30 = 1.014 soru). Bulut ortamında PDF.js 5.6.205 ile önce 997, sonra 1.014 soru bölgesi; 1.014/1.014 basılı numara ve cevap harfi bağımsız Poppler çıktısıyla birebir, 54 ortak köklü soru. Dar sütun sınırı, bölünmüş sayı ve eksik noktalama için özgün sentetik regresyon eklendi; mevcut sentetik 120/225 ve dört/beş şık doğrulaması geçti. Bir boşluk doldurma yönergesinde basılı aralık hatalıydı; tam bağımsız boşluk numaralarıyla doğrulandı. Kaynak gerçek PDF/cevap anahtarı depoya eklenmedi. Uygulamanın kilitli PDF.js 4.10.38 sürümü, üretim tarayıcısı, fiziksel iPhone ve önceki iki gerçek dosyanın yeniden kabulü henüz doğrulanmadı. `scripts/pdf-text-regression.mjs` gerçek dosya yolunu dışarıdan alır; `scripts/real-pdf-regression.mjs` ile tarayıcı kabulü ayrıca yapılır.


### WebKit yerleşim hataları (2026-12-10)
Önceki ana dal ve PDF PR'ında aynı iki WebKit testi başarısızdı: program kartının iç `<header>` öğesi global sticky/z-index stilini alarak sabit menüye tıklamayı engelliyordu; kısa yatay görünümde soru görseli sıfır yükseklik raporluyordu. Üst çubuk stili yalnız `.top-app-bar` ile sınırlandı. Yatay soru/çizim yüzeyi grid'in ayrılmış alanına sabitlendi; iç içe flex yüzde boyutları ve boyut kapsaması kaldırıldı. Test görüntünün kodu çözülmüş ve optiğin üstünde görünen gerçek yüksekliğini ölçer; 80 px eşiği korunur. PDF ve veri şeması değişmedi; fiziksel iPhone kabulü ayrıca açıktır.


### Kullanıcı kapsamı — rafine soru kartı geçişi (2026-12-10)
Arka plan resmi yerine aynı yerleşim ve kararlı kimlikli iki gerçek soru kartı. Ön kart sürüklemede küçülür, sonraki kart %96→%100 ölçeğinde görünür, döndürme ve ikinci yerleşim yok. Optik alanı sabit; 260 ms, iptal dönüşü, azaltılmış hareket ve ani yenilemede kaydetme. `tests/swipe-optic.spec.ts` düğüm kimliği, konum, boyut ve hareket tercihlerini sınar. Veri ve PDF ayrıştırma şemaları değişmedi.

### Kullanıcı kapsamı — aynı ekranda soru değerlendirmesi
Anlık geri bildirim mevcut soru/çizim yüzeyini değiştirmeden açılan küçültülebilir, karartmasız kart. Doğru/yanlış/boş/anahtarsız durumları, mevcut çözüm ve isteğe bağlı hata nedeni/anlama durumu; bilgiler cihazda denemeye bağlı saklanır. Devam premium kart geçişini başlatır. Video üretimi veya aktarımı bu kapsamda yoktur.

### Değerlendirme kartı yoğunluğu
Kapalı hata nedeni ve çözüm kontrolleri aynı satırda, çözüm var/yok durumu açıkça görünür. Açıklama uzadığında yalnız kart gövdesi kayar; devam düğmesi sabit kalır. 320 px kısa ekran ve çözümü olan/olmayan kayıtlar için regresyon eklenmiştir.


## Kullanıcı kapsamı — native iOS hızlı deneme (2026-12-13)
Ayrı native ürün yüzeyi `ios-native/`: 120 özgün örnek soru, 165/50/25 dk, optik ve güven kaydırma portu, kalem/geri al/zoom, sonuçlar, yanlışlar, hata nedeni, cihazda kaydet/yeniden aç. Swift saf motor testleri geçti; web/PDF ve Paket 14/15 durumu korunur. App Store gönderimi ve fiziksel iPhone kabulü ayrı raporlanır.

## G serisi · 14 Aralık 2026

[G-SERIES.md](G-SERIES.md) paket sırasını, durumları ve kabul standardını tutar. [G01 teslimi](docs/g-series/G01.md) mevcut özellikleri ve veri sözleşmesini belgeler. G02–G12 başlatılmadı.

## G02 · 14 Aralık 2026

[Defterim soru geçmişi](docs/g-series/G02.md) mevcut girişimleri kullanır. [G serisi durum tablosu](G-SERIES.md) günceldir. G03–G12 bekliyor.

- [G03 · Öğrenme kontrolü](docs/g-series/G03.md) tamamlandı. Tarihli öz değerlendirme, isteğe bağlı temiz kontrol oturumu ve farklı soru bazlı Tekrar başarım listeleri eklendi. Günlük tekrar planı değişmedi.

## G04 · 14 Aralık 2026

[Günün Beşi](docs/g-series/G04.md) günlük seçim, öncelik, gece yarısından sonra devam ve sonuç özetini mevcut tekrar altyapısında birleştirir. [G serisi durum tablosu](G-SERIES.md) geçerlidir. G05 ve sonrası başlatılmadı.

## G05 · 14 Aralık 2026

[Kişisel Deneme Talebi](docs/g-series/G05.md) ile Güncel kayıtları filtrelenir, yerel kaynak PDF’si ve talep metni hazırlanır. Ürün kararıyla otomatik deneme üretimi kapsamdan çıkarıldı. Duayen hizmet alıcısı tanımlı değil. G06 ve sonrası başlatılmadı.

## G05-B · 14 Aralık 2026

[İlk Kullanım ve Örnek Test Deneyimi](docs/g-series/G05-B.md) ilk PDF öncesinde isteğe bağlı, yerel ve geçici çalışma sunar. Gerçek çözüm, sonuç, Defterim, PDF ve tekrar akışları kullanılır. Örnekten hizmet talebi iletilmez. [G05 regresyon tabanı](docs/g-series/G05-B-baseline.md) karşılaştırma için saklandı.

## Study Web bağlantısı

Kullanıcının bağımsız web paketleri [Study Web durumunda](docs/study-web/STATUS.md) izlenir.

W01, çevrimdışı açılış ve koç videosu ağ sınırı kanıtlarını [W01 tesliminde](docs/study-web/W01.md) izler. G ve M3E paket durumları kendi listelerindedir.

[W02](docs/study-web/W02.md), haftalık çalışma günü hedefinin, takvim ve yedek dönüşünün web kanıtını izler.

[W03](docs/study-web/W03.md), ilk örnek çalışmayı, Bugün önerisini ve mevcut Plan görevlerine geçişi izler.

[W04](docs/study-web/W04.md), G04 sıralamasıyla kısa dönüşü ve gece yarısını aşan tek günlük oturumu izler.

[W05](docs/study-web/W05.md), serbest pratikte açık geri bildirim ve sonuç ekranındaki kanıtı izler.

[W06](docs/study-web/W06.md), soru düzeyindeki gecikmeli kontrolü ve doğrulanmış ailelere dayalı üç aşamayı izler. Konu yıldızları için doğrulanmış içerik gerekir.

[W07](docs/study-web/W07.md), öğrenciye ait haftalık rapor, karşılaştırma ve kişisel rekor kanıtını izler.

[W08](docs/study-web/W08.md), web serisinin bütünleşik kabulü ve durma noktasıdır. [Web kabul raporu](docs/study-web/WEB-KABUL.md).

### TYT Matematik · 1.1 Temel Kavramlar

Web uygulamasında tamamlandı. Bugün ekranından 15 alt konuya, 60 parçaya, 179 numaralı örneğe ve bir yönlendirmeli alıştırmaya erişilir. Öğrenci çizim yapabilir, çözümü açabilir ve aynı tarayıcıda kaldığı adımdan devam edebilir. AYT ve diğer dersler henüz kapalıdır. Fiziksel cihaz kabulü ayrıdır.

Soru ekranı güncellendi. Kalem varsayılan araç oldu ve çizim alanı kullanılabilir yüksekliğe uyarlanıyor.

[TYT bakım kaydı](docs/study-web/TYT-CI.md), Playwright test toplama hatasını ve dar ekranda ilk çalışma eylemlerini doğrular.

### TYT Matematik · Duayen F01–F03 seri aktarımı

- [x] Kaynak ZIP doğrulama ve otomatik fasikül kataloğu.
- [x] 0. adım formüller, kitap sırası, kalemli alıştırmalar ve değerlendirme sonrası test çözümleri.
- [ ] Fiziksel iPhone kabulü; yayın CI sonucu ayrıca takip edilir.

### TYT Matematik · F04–F06

- [x] F04, F05 ve F06 bağımsız fasikül olarak katalogda; F06: 15 konu, 30 ders, 43 formül/yöntem, 192 soru. Mevcut kimlikler ve öğrenci çizimleri korunur.
- [ ] Fiziksel cihaz ve bağımsız öğrenci pilotu.

### TYT Matematik · F07

- [x] Özdeşlikler ve Çarpanlara Ayırma: 15 konu, 30 ders, 30 formül/yöntem, 192 soru. Mevcut kitap kimlikleri korunur.
- [ ] Fiziksel cihaz ve bağımsız öğrenci pilotu.

### TYT Matematik · F08
- [x] Oran ve Orantı: 15 konu, 30 ders, 30 formül/yöntem, 192 soru. Mevcut kitap kimlikleri korunur.

### TYT Matematik · F09
- [x] Problemler: 15 konu, 30 ders, 30 formül/yöntem, 192 soru; yapıya özgü ipuçları ve 267 model kontrolü. Mevcut kitap kimlikleri korunur.

### TYT Matematik · F10
- [x] Veri ve İstatistik: 15 konu, 30 ders, 30 formül/yöntem, 192 soru; 26 ölçekli istatistik grafiği ve 267 istatistik kontrolü.

### TYT Matematik · F11
- [x] Mantık: 15 konu, 30 ders, 30 formül/yöntem, 192 soru; doğruluk tabloları, niceleyiciler ve ispat, 2957 bağımsız doğruluk tablosu satırı denetimi.

### TYT Matematik · F12
- [x] Kümeler: 15 konu, 30 ders, 30 formül/yöntem, 192 soru; iki ve üç kümeli Venn şemaları, 3477 bağımsız üyelik/alt küme/ikili taraması ve bölge kontrolleri.

### TYT Matematik · F13
- [x] Fonksiyonlar: 15 konu, 30 ders, 30 formül/yöntem, 192 soru; ölçekli fonksiyon grafikleri, bileşke ve ters fonksiyon.

### TYT Matematik · F14
- [x] Polinomlar: 15 konu, 30 ders, 30 formül/yöntem, 192 soru; katsayı, değer, çarpım, bölüm, kalan ve köklerin sembolik doğrulaması.

### TYT Matematik · F15
- [x] İkinci Dereceden Denklemler: 15 konu, 30 ders, 30 formül/yöntem, 192 soru; diskriminant, tam kare, gerçek ve karmaşık kökler, parametreler ve kök-katsayı ilişkileri.

### TYT Matematik · F16
- [x] Sayma ve Olasılık: 15 konu, 30 ders, 30 formül/yöntem, 192 soru; sayma, faktöriyel, permütasyon, kombinasyon, binom, bağımlı ve bağımsız olaylar, koşullu olasılık.

### TYT Matematik · F17–F25 geometri
- [x] F17 Açılar ve Üçgenler: 15 konu, 30 ders, 192 bağımsız soru, PDF sürümleri ve ortak şekil verisi.
- [x] F18 Üçgenlerde Eşlik ve Benzerlik: 15 konu, 30 ders, 192 bağımsız soru, PDF sürümleri ve ortak şekil verisi.
- [x] F19 Üçgenin Yardımcı Elemanları: 15 konu, 30 ders, 192 bağımsız soru, PDF sürümleri ve ortak şekil verisi.
- [x] F20 Dik Üçgen ve Trigonometri: 15 konu, 30 ders, 192 bağımsız soru, PDF sürümleri ve ortak şekil verisi.
- [x] F21 Üçgende Alan: 15 konu, 30 ders, 192 bağımsız soru, PDF sürümleri ve ortak şekil verisi.
- [x] F22 Çokgenler ve Dörtgenler: 15 konu, 30 ders, 192 bağımsız soru, PDF sürümleri ve ortak şekil verisi.
- [x] F23 Çember ve Daire: 15 konu, 30 ders, 192 bağımsız soru, PDF sürümleri ve ortak şekil verisi.
- [x] F24 Analitik Geometri ve Geometrik Dönüşümler: 15 konu, 30 ders, 192 bağımsız soru, PDF sürümleri ve ortak şekil verisi.
- [x] F25 Katı Cisimler ve Ölçme: 15 konu, 30 ders, 192 bağımsız soru, PDF sürümleri ve ortak şekil verisi.
