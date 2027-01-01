# Duayen Study

## Flutter + Rust mobil hedefi

TestFlight dalı [Flutter tasarım turuyla](mobile/README.md) açılır. Gerçek Study alanı ayrı erişilebilir.

`mobile/`, Study’nin Android ve iOS hedeflerini tek Flutter uygulamasında toplar. Ana sekmeler Flutter’da, standart optik puanlaması yerel Rust’ta çalışır. [Mobil derleme ve kabul](mobile/README.md)

## Ortak soru çözümü

Doğrudan PDF, Kitaplık sayfa seçimi ve fasikül soruları aynı çözüm ekranında açılır. Süreli denemede kalan süre, süresiz çalışmada geçen süre gösterilir. Sayfada gezinmek için **Kaydır** kullanılır. Cevap ve eminlik optikten işaretlenir. Eminlik açıkken cevabı seçince standart üç seçenek görünür. Yukarı kaydırma Kararsızım olarak işaretler ve ilerletir. Doğrudan PDF ve Kitaplık aynı eminlik ayarını kullanır. Eminlik kapalıyken optiğin üstünde bu seçenekler için yer ayrılmaz. Kitaplık’tan başlatılan Test ve Deneme oturumları cevapları sonuçta gösterir. Hazırlık ekranında Serbest pratik seçilirse Kontrol et kullanılabilir. Kontrolü atlayıp kaydırarak ilerlemek de mümkündür.

Bitmiş, anahtarlı PDF ve fasikül testlerindeki yanlışlar aynı Defterim listesine girer. Deneme kontrolünde, sonuçta ve soru incelemede cevabı işaretlenmemiş sorular **Boş** görünür. Defterim’de boş çalışma kaydı oluşması için öğrencinin soruyu açıkça boş bırakması gerekir. Açık uçlu alıştırmalar aynı kalem ve gezinmeyi kullanır, ilerlemesi fasikülde kaydedilir. Uzun bir Kitaplık PDF’sinden sayfa seçildiğinde diğer sayfaların metni anahtarı eşleştirmek için okunur, yalnız seçilen sayfalar görsele dönüştürülür.

- `src/Solver.tsx` ve `src/useSolver.ts` ortak çözüm ekranını ve oturumu yönetir. PDF, ZIP, Kitaplık, fasikül, plan ve tekrar girişleri hazır soru bankasını veya kayıtlı oturumu bu modüle verir.
- `src/attemptLifecycle.ts` ortak oturum oluşturma ve tamamlama kurallarını taşır. Fasikül testinde ilerleme ile bitmiş girişim aynı işlemde kaydedilir. `src/Study.tsx` ortak sonuç özetini, `src/learning.ts` kişisel girişimlerden Defterim havuzunu üretir. Yalnız eski fasikül ilerlemesinde bulunan sonuçlar aynı özette salt okunur açılır.
- `src/AnswerSheet.tsx` bitirmeden önceki kontrolde ve deneme özetinde öğrencinin tüm optiğini soru sırasıyla gösterir. Dolu şık ve eminlik emojisi kaydedilen işaretten gelir. Bir satırdan soruya dönülür. Cevap anahtarı, sonuç ve soru süresi teslimden sonra görünür.

## Fasikül ve odak yedeği

**Profil → Verilerim → Tek tıkla yedekle**, kişisel JSON’a fasiküldeki okuma konumunu, yarım testte son açık soruyu, işaretleri, açıkça boş bırakılan soruları, çizimleri ve kaydedilmiş odak oturumlarını ekler. Eski kişisel yedekler açılmaya devam eder. Aynı dosyayı yeniden yüklemek kayıtları çoğaltmaz. Çakışan cevap veya çizimde mevcut cihazdaki düzenleme korunur. Kaynak PDF arşivi **Kitaplığı taşı** üzerinden aktarılır. [Geçişte korunacak veriler ve kabul testleri](docs/study-web/MIGRATION-ACCEPTANCE.md).

## Normal PDF yüklemesinde motor karşılaştırması

PDF’yi normal yükleme yoluyla açıp sayfa aralığını seçin. **Motorları karşılaştır**, aynı aralıktaki PDF.js, Go ve Rust soru sonuçlarını, kırpımları, cevap anahtarı eşleşmelerini ve analiz sürelerini yan yana gösterir. Anahtar araması belgenin tamamını kapsar. Kırpımlar ortak PDF.js sayfa görüntülerinden üretilir. Süreler motor açılışı, sayfa çizimi ve OCR’ı içermez. Go ve Rust cevabı doğrudan PDF’den ararken PDF.js hazırlanmış metni kullanır.

PDF.js varsayılan seçimdir. Go ve Rust önerileri tek tek doğrulanana kadar puanlamaya girmez. **Seçilen sonuçla başlat** yalnız seçili soruları normal çalışma kaydına alır. Karşılaştırmayı kapatmak veya aralığı değiştirmek geçici sonuçları siler. Karşılaştırma en fazla 128 MiB PDF’lerde kullanılabilir. Go ve Rust’ın taranmış PDF ve ortak soru kökü tespiti pilot kapsamıyla sınırlıdır. Normal PDF.js ve OCR akışı kullanılabilir.

`src/PdfEngineComparison.tsx` arayüzü, `src/pdfComparison.ts` sonuç ve anahtar eşlemesini, `src/pdfEngineWorker.ts` iki WASM Worker’ının yaşam döngüsünü yönetir. Odaklı kabul için `npm run build` ve `npx playwright test tests/pdf-engine-comparison.spec.ts` çalıştırın.

## PDF motoru pilotu

Bugün ekranından **Güncel PDF motorunu dene** panelini aç. Rust veya Go seç, kendi PDF'ni kullan ya da özgün örnek PDF'yi indir. Sayfa aralığı kipi bir seferde en fazla 32 sayfayı analiz eder. Sondan tarama, numaralı İngilizce YDT denemelerinde cevap bağlantılarını önerir. Cevabı doğrulamadığın sorular puanlama dışında kalır. Kırpımı önizleyebilir ve seçilen sorudan başlayarak 24 adede kadar soruyu Study'de açabilirsin. PDF cihazda işlenir.

Paneli kapatarak mevcut PDF girişine dönebilirsin. Eski kaynak ağacı `study-before-engine-pilot` yerel etiketiyle korunur. Pilot başlangıç commit'i `5028e9d`, iki Worker'ın kaynak commit'i `63b835a`. Binary parmak izleri `public/engine-pilot/manifest.sha256` dosyasındadır.

Yerelde `npm ci` ve ardından `VITE_DEPLOY_ROOT=1 npm run dev -- --port 3000` ile aç. Chromium duman testi için çalışan uygulamaya karşı `node scripts/engine-pilot-smoke.mjs` çalıştır. Sistem Chromium kullanılıyorsa `CHROMIUM_PATH` ile yolunu ver.


## Defterim ve çıktı

Koçuma sor, Anladım ve Sonraki soru tek satırdadır. Son soruda Bitir incelemeyi kapatır. Sonraki soru sonucu değiştirmez. Hata nedeni seçildiği anda kaydedilir. Anladım, ilgili denemenin sonucunu korur ve kaydı Geçmiş’e taşır. Bu satırlar yanlış PDF’sinden çıkarılır. Koç listesindeki Anladım aynı deneme kaydını ve koç listesini tek işlemde günceller.

PDF’de hata nedeni seçilmemişse Belirtilmedi yazılır. Yanıtlar sona alınırsa neden de cevap anahtarına taşınır. İndirme tek başına kayıtları değiştirmez. PDF’yi kaydettim onayı yalnızca seçili güncel kayıtları pdfArchived ile geçmişe alır. Eski sürümlerin iki işlem için kullandığı ortak understood kayıtları korunur. Geçmiş’ten Geri al ile ilgili son kayıt yeniden güncele alınabilir.

## Soru inceleme akışı

Defterim ve deneme incelemesinde soru görselini sola sürükleyerek sonraki soruya, sağa sürükleyerek önceki soruya geçilir. Kalem, silgi veya yakınlaştırma kullanırken hareket soru değiştirmez. Denemede Kaydır ile gezinmeye dönülür. Koçuma sor ve Anladım sonraki soruya ilerler. Son soruda ekran açık kalır. Defterim oturumu açılış sırasını korur.

## Deneme tekrarı ve soru inceleme

Study.tsx içindeki ResultSheet, seçili sonuç filtresinden bağımsız olarak yanlışları, açıkça boş bırakılanları ve tahminle veya kararsız cevaplanan doğruları deneme sırasıyla tek oturumda açar. main.tsx ve Defterim aynı ReviewActions satırını kullanır. Koçuma sor, soruyu cihazdaki görüşme listesine ekler. Anladım işlemi ilgili deneme kaydını günceller.

## Gelişim

Genel bakış ve Konular, seçilen dönemdeki tamamlanmış çalışmalarda her soru kimliğinin son işaretlemesini sayar. Yalnızca açıkça boş bırakılan sorular boş sayılır. Anahtarsız yanıtlar ayrı gösterilir. Haftalık grafikte aynı soru çalışıldığı her gün bir kez sayılır. Geçmiş tüm oturumları ayrı tutar. Tekrar önerisi, Defterim’de hâlâ bekleyen soruların en çok olduğu konudan en fazla beş soru açar.

## V2 öğrenci arayüzü

- Bugün tek bir başlangıç eylemi önerir. Öncelik yarım oturum, bugünkü uygun görev, vadesi gelen tekrar ve son olarak kendi kitabındır. İlk ekranda kitap ekleme ve bellekte çalışan beş soruluk örnek bulunur.
- Kitaplık kişisel rafta açılır. Raf boşsa yedi örnek gösterilir. `/#demo` örnekleri doğrudan açar. Örnek oturumlar geçicidir. **Kaynak ekle** menüsünden PDF ekleyebilir, rafa eklemeden çalışabilir veya ZIP paketi açabilirsiniz.
- **Defterim** yanlışları, bilinçli boşları ve emin olunmayan doğruları gösterir. Girmediğiniz sorular boş sayılmaz. `src/Study.tsx` filtreleme ve incelemeyi, `src/notebookPdf.ts` cihaz içi A4 üretimini yönetir. Öğrenci indirmeyi doğruladıktan sonra seçilen kayıtlar Güncel listesinden çıkar. Geçmiş tüm tarihleri kapsar. Güncele geri alma mümkündür.
- **Plan** haftalık görevleri ve video çalışmalarını toplar. **Gelişim** dönem özeti, konu analizi, tamamlanan denemeler ve haftalık raporu içerir. Hedef ve koç modu Profil’dedir.
- `src/main.tsx` çalışma akışlarını bağlar. `src/study.css` mobil alt menü ve masaüstü kenar çubuğunu biçimlendirir. `src/focusClock.tsx` yalnızca kullanıcının başlattığı Odak oturumlarını sürdürür. Eski açık sayaç geçen süreyle duraklatılır. Deneme süresi bağımsızdır.

### Defterim · soru inceleme

`src/Study.tsx` içindeki Inspection, soru satırından açılır. Üst oklar süzülmüş listedeki sırayı izler. Hata nedeni, cevap bilgileri ve işlem düğmeleri aynı görünümde kalır. Soruyu büyütmek için görsele dokunun. Büyütülen görsel kendi alanında kayar. `src/study.css` kısa yatay ekranlarda bilgileri görselin yanına taşır. `tests/inspect.spec.ts` ekran sınırlarını ve kayıt geçişlerini denetler.

### Cevap cetveli ve günlük plan

- `src/Study.tsx` içinde deneme özeti ve Defterim aynı soru satırını kullanır. Numara, verilen yanıt, cevap anahtarı, eminlik ve aktif süre birlikte okunur. Satırı seçerek soru açılır. Boş, yanıtsız ve anahtarsız sonuçlar ayrıdır.
- Güncel bölümünde aynı soru kimliği için son işaretleme ya da açıkça boş bırakma esas alınır. Önceki kayıtlar Geçmiş altında oturumlara göre korunur. Tekrar sırasında aynı kimlik bir kez seçilir. Farklı yüklemeler görüntü benzerliğiyle birleştirilmez.
- `src/ProgramPanel.tsx` görev açıklamasını satıra dokununca açar. Ödev ve videolarda soldaki daire tamamlamayı kaydeder veya geri alır. Soru görevleri yanıt sayısıyla ilerler. `src/dataMerge.ts` geri alırken yalnızca aynı ve değişmemiş tamamlanma kaydını kaldırır.

### Kitaplık entegrasyonu

`kitaplik/index.html` ikinci Vite girişidir. `kitaplik/vendor/` altında Library'nin yayınlanmış arayüz modülleri (index-CK7PpER1, Reader-DncgZNJT, Transfer-BGs69R5B ve stilleri) yer alır. React, PDF.js, işçi dosyası ve fontlar Study derlemesinden gelir. Yeni Library sürümü otomatik çekilmez. Güncellerken oturum, çizim, belge ve arşiv şemalarını kontrol edin. Çalışma kartı ekranı ve kart oluşturma kapalıdır. Arşiv uyumluluğu için kart bağlantılarını doğrulayan yardımcı modül korunur.

`kitaplik/host.js` aynı kaynaktaki çerçeveyi Study'nin üst çubuğu ve gezinmesiyle birleştirir. Okuyucu ve modallar açıldığında tam ekran kullanır. `src/LibraryShelf.tsx` kaynak ve pencereyi doğrular. Kitap, sayfa aralığı, ders ve geri bildirim seçimi `library.start` ile Study'ye aktarılır. Soru tespiti, hazırlık, çözüm ve kişisel sonuçlar Study'de yürütülür. 30 sayfadan büyük kitaplarda yalnız seçilen sayfalar görüntüye çevrilir. Aralık dışındaki anahtarlar yoksa hazırlıkta elle anahtar girilebilir.

PDF’ler, işaretler ve notlar bu alan adına ait yerel depodadır. Önceki alan adındaki belgeleri almak için orada **Kitaplığı taşı** ile arşivi indirin. Study’de **Profil → Verilerim → Kitaplığı taşı** ile içe aktarın. Study'nin çalışma yedeği ile PDF arşivi ayrı kalır.

Odaklı kabul için `npm run build && npx playwright test tests/study-v2.spec.ts tests/navigation.spec.ts` çalıştırın.

Türkçe, yerel verili, statik soru çözme uygulaması.

İlk ziyarette Bugün açılır. Profil → Görünüm üzerinden açık, koyu veya sistem teması seçilir. Depolama ve yedekler Verilerim, Türkçe OCR ise Çevrimdışı kullanım bölümündedir.

## Kurulum
Node 22+ ile `npm install`, `npm run build`, `npm run preview`.
Üretim adresi yerelde /duayenpdf-study/ altındadır. GitHub Pages kaynağı GitHub Actions
olmalıdır. Ana dalda derleme ve Pages yayını testlerden ayrı koşar; site build biter
bitmez güncellenir, Playwright/OCR regresyonları paralel raporlanır.

## Kullanım alanları
- **Öğrenci** menüsü Bugün, Kitaplık, Defterim, Plan ve Gelişim sekmelerinden oluşur.
- **Eğitim koçu:** Programlar (taslak/şablon/düzenleme/önizleme/paylaşım ve ayrı PDF/ZIP materyal hazırlığı), Raporlar (öğrenci dosyaları ve arşiv), Profil. Profil → Koç modu üzerinden rol değiştirilebilir, üyelik gerekmez.
- `WorkspaceNav.tsx` role özgü kısa menü ve sekme doğrulaması; ≥768px’te sol Navigation Rail (210px), mobilde alt bar. `main.tsx` çalışma alanı yönlendirmesi ve görev özeti; `ProgramPanel.tsx` yalnız program işlemleri, `ReportPanel.tsx` ayrı rapor alanı. Sekme seçimi aynı oturumda (sessionStorage) hatırlanır; veritabanı/kişisel yedek şeması değişmez. Optik/PDF hazırlama sırasında menü gösterilmez ve çıkışta önceki çalışma alanına dönülür.
- Önizleme sunucusu açıkken `node scripts/navigation-smoke.mjs`; otomatik kabul: `tests/navigation.spec.ts`. 320/390/1280 px Chromium çevrimdışı kullanıcı akışları doğrulandı. Fiziksel telefon kabulü Paket 14.

## Uçak modu
İlk açılışta Ayarlar üzerinden uygulamanın çevrimdışı hazır olmasını bekleyin.
Türkçe OCR paketini isteğe bağlı indirin. Sekmeyi kapatın, ağı kesin,
aynı tarayıcı profilinde yeniden açın ve yeni tarama PDF'sini seçin.
Manuel seçim için sayfa üzerinde iki dikdörtgen çizip soruları hazırlayın.
Şık seçin, kalemle işaretleyin, sonraki soruya geçin; yeniden açıp devam edin.

## ZIP şeması (v1)
manifest.json: version (1), id, title, questions dizisi. Her soru id, section,
number, labels, images (ZIP içi PNG yolları), isteğe bağlı answer (doğrulanmış
şık), objective ve solution alanları taşır. Çok bölgeli sorular ve ortak
kökler sıralı PNG listesinde tutulur. Girişimler ayrı IndexedDB kaydındadır;
kişisel yedek JSON olarak indirilir. Paket öğrenci verisi içermez.

## Örnekler
public/examples altında özgün metin ve tarama PDF'leri bulunur.
`python scripts/fixtures.py` ile tekrar üretilebilir.
`npx playwright install chromium webkit` sonrasında `npm test`, üretim önizlemesini Chromium ile ve kaynak bağlantısı kesintisini WebKit ile test eder.
Tarayıcı gerektirmeyen sentetik PDF sayım ve OCR çapa regresyonları için
`node --experimental-strip-types scripts/pdf-detection-unit.mjs` çalıştırın.

Doğrudan Chromium kabul akışı: önizleme sunucusu açıkken
`CHROMIUM_PATH=/usr/bin/chromium npm run test:smoke`.
Bu akış masaüstü ve 390px mobil boyutunda gerçek çevrimdışı OCR,
optik değişikliği, kalem ve yeniden açma senaryosunu sınar.

## Öğrenci akışı
PDF seçimi sırasında Test (anında sonuç) veya Deneme (sonuçlar bitişte) ve sayfalar belirlenir. Çalışma ayarlarında süre, eminlik ve isteğe bağlı cevap anahtarı incelemesi bulunur. Varsayılan yolda Study soru algıladıktan sonra oturumu başlatır. Soru bulunamazsa, kullanıcı anahtar incelemesi isterse veya rafa eklemeden çözmeyi seçerse hazırlık ekranı kullanılır.

## Öğrenme geçmişi
Kalem, silgi ve geri alma soru ekranında kalır. Yakınlaştırma ve uzaklaştırma ayarlardadır. Eminlik için yanıt satırını sağa (eminim), yukarı (kararsızım) veya sola (tahmin ettim) kaydırın ya da düğmelere basın. Bitmiş denemeler Gelişim → Geçmiş bölümündedir.

## Otomatik cevap anahtarı
PDF metni ve yerel OCR; test sonu kısmi bloklarını ve kitapçık sonundaki toplu anahtarları tanır. Test bazında başlangıç/bitiş sayfası, beklenen soru sayısı ve basılı numara→şık haritası çıkarılır. Soru görselleri cevap anahtarı sayfalarından üretilmez. Eşleştirme dizi sırasına değil `(testId, basılı soru numarası)` kimliğine dayanır; eksik veya çelişkili eşleşme sonraki cevapları kaydırmaz. Numaralandırma boşluğu kalırsa, yalnız ilgili testin sayfa aralığı Türkçe OCR ile seyrek metin modunda yeniden taranır; bulunamayan numaralar ve sayfa aralığı kullanıcıya bildirilir. Desteklenen biçimler: numara-şık dizileri (1-A, 2:B, 3) C), dikey numara/şık çiftleri, yatay numara ve şık satırları, açık numara aralığı (1-4: A B C D). Koç materyal hazırlığında eşleşmeler düzenlenebilir; numarası belirsiz şık dizileri otomatik dağıtılmaz.

## Geliştirme rehberi
- `brand.ts` / `themes/atelier.css` / `themes/legacy.css`: marka metinleri ve geri alınabilir görsel kimlik.
- `main.tsx`: PDF hazırlama, optik çözme, günlük tekrar, hedef ve ayarlar ekranı.
- `swipeCode.ts`: optik ve soru yüzeyi kaydırmalarını yön kodlarına (güven/boş) eşler; eşik ve yön kararları saf fonksiyon olarak test edilebilir.
- `pdf.ts` / `pdfLayout.ts`: PDF.js konumlarıyla dinamik sütun ayrımı, basılı sayı ve sıralı A–D/A–E doğrulaması, bozuk gömülü fontlarda yalnız sayısal çapa onarımı; soru işareti veya sayfa geneli görsel tek başına soru kanıtı değildir. Son şıktan sonraki bağlı satırlar dahil edilir, sonraki numara sınırı aşılmaz. Görsel kırpma sayfa bazlıdır (en fazla iki çözülen sayfa); numara metadata olarak korunur.
- `learning.ts`: soru kimliğine göre son sonuç, güven filtreleri (A01) ve günlük seçkinin geçmiş verisi (A02).
- `spacedRepetition.ts`: A03, tamamlanmış denemeleri tarih/kimlik sırasıyla değerlendirir. Başarılı hatırlama 1/3/7/14/30 gün; ilk yanlış/boş/kararsız/tahmin aynı gün, sonraki zayıf sonuç ertesi gün. Erken başarılı tekrar mevcut aralığı büyütmez veya geciktirmez. Cevabı olup anahtarı olmayan soru başarı sayılmaz; arşivlenen/gizlenen sorular seçkiye girmez. Günün Beşi en eski vadesi gelen en fazla beş soruyu seçer.
- Aralıklı tekrarın kaynağı deneme geçmişidir; yeni denemelerde yerel `reviewedDay` saklanır, `reviewSchedule` IndexedDB anahtarı hesaplanan aşama ve vade önbelleğidir. Kişisel yedek v4 denemeleri taşıdığı için takvim geri yüklemede yeniden hesaplanır; eski yedekler desteklenir.
- `storage.ts`: duayenpdf-study IndexedDB kapsamı; tek işlemde tutarlı okuma ve atomik read-modify-write (`readMany`, `mutate`, `mutateMany`). Paket 12: DB v2, `attempts`, `banks` ve `media` depoları. V1 denemeler/programlar ilk atomik işlemde referanslı biçime taşınır; kaynak kayıt ancak işlem başarıyla bitince kaldırılır. Eski açık sekme yükseltmeyi engellerse kapatıp yeniden açma bildirimi gösterilir. Kişisel yedek v4 ve program paketleri taşınabilir tam biçimde kalır.
- `dataMerge.ts`: Paket 10, kalıcı kimlikli kayıt değişikliklerini en güncel IndexedDB verisine uygular. `storageCodec.ts` içerik anahtarları ve alan sırasından bağımsız eşitlik; hash çakışması tam içerik karşılaştırmasıyla ayrılır. Deneme yazımında yalnız ilgili kayıt ve küçük sürüm dizini güncellenir; değişmeyen materyaller tekrar yazılmaz. Başka sekmenin bağımsız deneme, program, not ve arşiv kayıtları korunur; aynı kayıt çakışmasında yeni değişiklik uygulanmaz, kullanıcıya bildirilir ve güncel kayıt açılır. Sekmeler arası görünüm yeniden açma veya kendi sonraki kaydında güncellenir.
- `attemptRecovery.ts`: Yeni deneme açılmadan bankası IndexedDB’ye yazılır. Ani sayfa yenilemesinde bekleyen cevap/çizim/konum değişiklikleri sekmeye özgü sessionStorage günlüğünden, güncel kayıtla çakışma yoksa atomik olarak kurtarılır; PDF görselleri günlüğe kopyalanmaz. SessionStorage kullanılamazsa IndexedDB kayıtları kaynak olmaya devam eder.
- `activity.ts`: yeni denemede soru/deneme kimliğine bağlı yerel gün etkinliği; süre gece yarısında bölünür. Paket 11: her yerel günün son cevap/değerlendirme/güven durumu `activity.days` içinde saklanır; aynı gün düzenleme tek cevaplamadır, ertesi gün açık cevap seçimi yeni günlük etkinliktir. Gezinme/gece yarısı tek başına cevap sayılmaz. Önceki günler değişmez. Tarihli eski kayıtlar mevcut değerle bir kez dondurulur; kaybolmuş eski cevaplar geriye dönük üretilemez. Günlük hedef farklı soru sayısıdır (P04, A04).
- `backup.ts`: kişisel yedek v4 (kind=duayen-personal-backup), v2/v3 uyumlu içe aktarma (A05). Boş cevap anahtarı (eski boş metin dahil) anahtarsız olarak normalize edilir. Dışa aktarım kaydedilmiş tutarlı veriyi okur ve kendi içe aktarıcısıyla doğrular. Geri yükleme en güncel cihaz verisine tek işlemde birleştirilir. Aynı deneme kimliği çakışmasında mevcut cihaz kaydı kazanır; yeni kayıtlar eklenir. Eski denemelerden tarihli etkinlik üretilmez.
- `pack.ts`: öğretmen soru bankası v1 ZIP; kişisel yedekten bağımsız.
- `program.ts`: P01/P03/P07 program, görev, materyal ve öğrenci tamamlanma modeli; `programs` IndexedDB anahtarı taslak, alınan program, aktif kimlik ve yerel rolü saklar.
- `ProgramPanel.tsx`: öğrenci/koç geçişi, taslak düzenleme, gün görünümü, materyal seçimi, ilerleme ve yerel video bildirimi. PDF/OCR/ZIP hazırlama ve optik çözüm main.tsx üzerinden yeniden kullanılır.
- `programPack.ts`: P02, .duayenplan ZIP şema 1; manifest.json içinde kind, schema ve program (kalıcı kimlik, sürüm, görevler ve gömülü soru görselleri). Öğrenci verisi içermez. Dosya adı sürüm içerir. Aynı/eski sürüm tekrar aktarılırsa mevcut program korunur; yeni sürüm P10 önizlemesinden sonra uygulanır.
- Denemeler ve etkinlik kayıtları programId/taskId ile ilişkilidir; `taskProgress.ts` güncel görev ilerlemesini seçili farklı cevaplanan soru kimliklerinden hesaplar; hem öğrenci ekranı hem rapor kullanır. Yeni öğrenci tamamlanma bildiriminde yerel gün saklanır. Günlük kişisel soru hedefi bağımsızdır. Kişisel yedek v4 programları ve bildirimleri taşır.
- P05/P06 raporları programId/taskId, activity.ts ve öğrenci bildirimlerini kullanır; P09 program/görev modeli ve A11 konu analizlerini kullanır.
- `templates.ts` / `TemplatePanel.tsx`: A07/P08, koç taslağını yeni haftaya kopyalama ve üç hazır yerel şablon (TYT, LGS, eksik konu). Başlangıç tarihi seçilebilir; tarih farkı UTC takvim günüyle hesaplanır. Yeni program/görev kimlikleri ve v1 oluşturulur; materyal ve soru kimlikleri korunur, eski ilerleme aktarılmaz. Şablonlar mevcut düzenleyicide açılır, mevcut paket ve yedek şemaları değişmez.
- `revision.ts` / `RevisionPanel.tsx`: P10, program sürümü ve içerik karşılaştırması; yeni/eski/tekrar/çakışma ayrımı, eklenen/kaldırılan/değişen görevler ve eski-yeni soru ilerlemesi. Aynı sürümün farklı içeriği, soru kimliğinde görsel/şık değişimi ve görev türü kimliği çakışması engellenir; koç tür değiştirince yeni görev kimliği oluşturulur. Kaldırılan görevlerin deneme ve tamamlanma geçmişi silinmez. Program çakışması olan kişisel yedek birleştirilmez. Paket ve yedek şeması değişmedi.
- `insights.ts` / `InsightsPanel.tsx`: A08 koçuma sor işaretleri (soru/deneme kimliği, ders, konu, not, bekleyen/çözülen durum), A11 son tamamlanmış farklı soruların konu analizi. Anahtarlı yanlış/boş/kararsız-tahmin doğru oranı; anahtarsız sorular ayrı, puana dahil değil. Konu kazanımdan veya program görevinden gelir; yoksa açıkça belirtilmemiş gösterilir. `coachQuestions` IndexedDB ve kişisel yedek v4 isteğe bağlı alanı; referanslar doğrulanır, çakışmada cihaz kaydı korunur. Notlar haftalık rapora otomatik eklenmez; öğrenci isterse metin listesi indirir.
- `videoRecommendations.ts` / `YoutubeEmbed.tsx` / `VideoPanel.tsx`: öğrenci için geçerli koç video atamaları Plan'da yerel kapakla görünür. Sağlayıcının başka içeriklere geçişi engellenemediğinden öğrenci oynatması kapalıdır. Koç sihirbazında YouTube bağlantısı tek başına yeterlidir. Başlık ve kanal elle yazılabilir ya da Başlığı getir ile istenir. Koç önizlemesi yalnız açık oynatma tıklamasında iframe açar ve kapatılınca kaldırır. Video ve ödev tamamlanması öğrenci beyanıdır. Paket ve yedek şeması korunur.
- `focusSessions.ts` / `focusClock.tsx` / `FocusHero.tsx` / `FocusHistory.tsx`: Bugün’de Kronometre (varsayılan, girişte otomatik başlar) ve Pomodoro; durdurunca etiketle kaydedilir. Öğrenci hangi gün neye kaç dk çalıştığını Bugün’deki çalışma kayıtları listesinde görür (IndexedDB `focusSessions`, kişisel yedek v4).
- `report.ts`: program tarih aralığındaki tarihli etkinlikten farklı soru, sonuç, aktif süre ve görev tamamlanmasını hesaplar. `.duayenreport` JSON şema 2, dönem içi etkinlik/görev ilerlemesi ile rapor anındaki güncel görev durumunu ayrı taşır. Şema 1 okumaya devam edilir, güncel durum bilinmiyorsa açıkça belirtilir. Görüntü/cevap harfi içermez; `ReportPanel.tsx` önizleme, paylaşım ve koç arşivini yönetir. Arşiv `programs.reports` alanında; yedek v4 için isteğe bağlı, eski v4 dosyaları geçerlidir.
- Yol haritası: [ROADMAP.md](ROADMAP.md). Çalışma standartları: [AGENTS.md](AGENTS.md).
- `npm ci`, `npm run build`, `npm test`. GitHub Actions ana dalda Pages’i hızlı yayınlar; regresyonlar ayrı işte koşar ve yayını kilitlemez.

## Depolama ölçümü
Önizleme açıkken `node scripts/storage-benchmark.mjs` çalıştırılabilir. 40 sayfa/160 farklı soru için `python scripts/scale-fixture.py /tmp/duayen-scale.pdf` ve `node scripts/storage-benchmark.mjs /tmp/duayen-scale.pdf 160`. Bulut Chromium ölçümü (aynı iki deneme): eski tam deneme yazımı 4.206.289 JSON baytı / 121 ms; yeni tek deneme + dizin 774 bayt / 43 ms. İki denemenin eski mantıksal JSON boyutu 4.206.289 bayt; v2 depo değerlerinin JSON toplamı 2.140.781 bayt (%49,1 azalma). Yeni 40 sayfa tespiti 1,67 sn, hazırlık 4,26 sn; eski sürüm aynı sentetik dosyada 30 sn içinde hazırlığı tamamlayamadı. Bunlar tek yerel ölçümdür, fiziksel disk kullanımı veya telefon performansı değildir. Otomatik kullanılmayan materyal temizliği veri kaybı riskini önlemek için uygulanmamıştır.

## Cihaz kabulü (Paket 14)
- `pdfLayout.ts` / `answerKey.ts`: test/konu başlıkları, yerleşim ve basılı numara ile eşleme. Etiketsiz yeniden başlayan seri ve soru blokları aynı sırada ve numara kümeleri uyumluysa bağlanır; eksik numara diğer cevapları kaydırmaz. Örtüşen/çelişkili kümeler otomatik atanmaz. Açık ortak kökler soru sayısını artırmaz.
- `pdf.ts`: 4 milyon piksel/4096 kenar sınırı, sayfa bazında ilerleme ve tarayıcıya işlem arası zaman tanıma. Şema değişmedi.
- `fileTransfer.ts`, `programPack.ts`: koç sihirbazında **Programı indir** her zaman `.duayenplan` üretir ve indirir; isteğe bağlı cihaz paylaşımı; WhatsApp için indir + metin kopyala (wa.me dosya eklemez). Öğrenci Program → Koçumun programını yükle. Özel uzantılı seçimde OS filtresine bağımlılık yok; içerik doğrulanır.
- `scripts/device-transfer.mjs`, `scripts/pdf-acceptance.mjs`: bağımsız profiller, gerçek PDF, büyük PDF. Ayrıntılı ölçümler ve fiziksel iPhone kontrol listesi: [DEVICE-ACCEPTANCE.md](DEVICE-ACCEPTANCE.md).

Dosya okuma: `fileRead.ts` Blob API ve FileReader geri dönüşü, yerel dosya yeniden seçme bildirimi; dosya seçici okuma tamamlanana kadar sıfırlanmaz.


Paket 14 son kabul: ÖSYM kitapçıklarının son soru kırpmasından basılı altbilgi ayrılır. Çentikli yatay görünümde içerik/alt menü yan güvenli alanı kullanır; Safari’nin kısa yatay görünümünde başlık ile deneme araçları aynı satırda kalır. Dokunmatik giriş alanları 16 px'tir. Koç notu ve durumunun bekleyen yazımı, aynı sekmede yenileme sırasında güncel IndexedDB kaydıyla çakışmıyorsa kurtarılır; veri/aktarım şemaları değişmez.

`scripts/origin-outage.mjs`, üretim kaynağına bağlantıyı keserek önbellekten yeniden açılışı, yerel tarama PDF'si ve Türkçe OCR ile kayıt kalıcılığını sınar. `scripts/webkit-control.mjs`, Playwright emülasyonunun yerel dosya ve navigasyon davranışını uygulamadan bağımsız karşılaştırır. Komutlar ve fiziksel kabul durumu [DEVICE-ACCEPTANCE.md](DEVICE-ACCEPTANCE.md) dosyasındadır.

### Uzun PDF / tekrarlanan test regresyonu
Dar iki sütunlu sayfalarda sütun sınırı basılı soru numarasını kesmez; bölünmüş sayı glifleri ve noktalaması kayıp, komşu numarayla doğrulanan çapalar yeniden birleştirilir. Açık ortak kök aralıkları bozuk sayısal gliflerle de tanınır; boşluk doldurma yönergesinin aralığı hatalıysa yalnız eksiksiz bağımsız boşluk numaraları ve tespit edilmiş sorular birlikte doğruladığında kullanılır. Cevap eşleştirme ve veri şeması değişmedi.
Metin katmanı kabulü (Node 22.15+ ve Poppler): `node scripts/pdf-text-regression.mjs /path/to/book.pdf 1014 234 239 54`. Son parametre ortak köklü soru sayısıdır. `PDF_KEY_TEXT` ile bağımsız `pdftotext -layout` çıktısı da verilebilir. Bu kontrol tarayıcıdaki tuval kırpımı, OCR ve kalıcılık testlerinin yerine geçmez.

WebKit mobil yerleşimi: `.top-app-bar` dışındaki kart başlıkları sabit menünün üzerine yapışmaz. Kısa yatay denemede soru/çizim alanı ayrılan grid satırına sabitlenir, optik kontroller ayrı satırda kalır. Kabul: `tests/webkitOrigin.spec.ts` (fiziksel iOS yerine WebKit emülasyonu).

### Soru kartı geçişi
Deneme yüzeyi en fazla iki gerçek soru kartını aynı yerleşimde tutar. Sürüklenen kart döndürülmeden küçülür; önceden yerleşmiş sonraki kart %96→%100 ölçeğinde netleşir ve aynı DOM düğümü etkin soruya dönüşür. 260 ms geçiş, iptal dönüşü ve azaltılmış hareket tercihi desteklenir. Optik ve araç çubuğu için sabit ölçüler ayrılır; izinli hareket/cevap kodları, kalem, anlık geri bildirim ve kayıt kurtarma korunur.

Anlık soru değerlendirmesi aynı soru üzerinde karartmasız ve küçültülebilir bildirim kartı olarak görünür. Sonraki karta geçiş yalnız devam ile yapılır. Hata nedeni ve anlama durumu isteğe bağlı yerel deneme verisi; açıklamalı çözüm yalnız mevcutsa gösterilir, yoksa açıkça belirtilir. Yedek v4 eski kayıtlarla uyumludur.

Değerlendirme kartında hata nedeni ve çözüm kontrolleri tek kompakt satırdadır; çözüm durumu Var/Yok işaretlidir, olmayan çözüm açılmaz. Uzun açıklamalar yalnız kartın gövdesini kaydırır; Devam et her zaman görünür.


## Native iOS örnek deneme 1.0
Kullanıcı kapsamı (13 Aralık 2026): [`ios-native/`](ios-native/README.md) SwiftUI örnek deneme uygulaması. 120 özgün yapay zekâ sorusu, tam/branş süreleri, mevcut optik yönlerinin Swift portu, yerel sonuç/yanlış sınıflandırma. Bu native pilot, web/PDF/OCR kapsamını ve Paket 14 fiziksel kabul durumunu değiştirmez. Destek/gizlilik `public/ios-study/` altında.

## G01 · Akademik veri

Ortak kararlar src/learning.ts içinde. Günlük kayıtları src/activity.ts, tekrar zamanlarını src/spacedRepetition.ts, raporu src/report.ts yönetir. [Doğrulama ve veri sözleşmesi](docs/g-series/G01.md) · [G serisi](G-SERIES.md).

## G02 · Soru geçmişi

Defterim’de soru incelemenin üstündeki geçmiş simgesi aynı sorunun tamamlanan girişimlerini açar. src/questionHistory.ts mevcut kayıtlardan geçmişi türetir. [Teknik teslim](docs/g-series/G02.md).

### [G03 · Öğrenme kontrolü](docs/g-series/G03.md)

Defterim → Geçmiş → Öğrendim mi? ile anahtarı olan ve Anladım dediğin soruları isteğe bağlı kontrol edebilirsin. Gelişim → Genel bakış → Tekrar başarım bölümündeki sayılar ilgili soruları açar. `src/learningChecks.ts`, G02 geçmişinden beyanı ve kontrol sonucunu ayrı hesaplar. Sonuç, aynı sorudaki performansı gösterir.

### [G04 · Günün Beşi](docs/g-series/G04.md)

Bugün ekranından zamanı gelen en fazla beş farklı soruyu yeniden çözebilirsin. Yarım kalırsa Tekrara devam et ile aynı oturuma dönersin. Gece yarısını geçersen bitirdiğin gün de ikinci bir liste açılmaz. Sonuçta önceki yanlışlarından kaçını doğru cevapladığını görebilirsin. Anladım kayıtlarının isteğe bağlı kontrolü Defterim'de kalır.

### [G05 · Kişisel Deneme Talebi](docs/g-series/G05.md)

Defterim → Güncel → Özel deneme iste yolundan soru türlerini, dersleri, dönemi ve kaynağı seç. Soruları inceleyip tek tek çıkarabilir, cevap anahtarı ve hata nedenlerini isteğe bağlı ekleyebilirsin. PDF’yi önizledikten sonra indir veya talep metniyle paylaş. Bu işlem kayıtlarını arşivlemez. Otomatik deneme üretimi yoktur.

Duayen talep alıcısı henüz tanımlanmadı. Doğrulanmış hizmet adresi geldiğinde `src/examRequest.ts` içindeki `requestRecipient` değerini güncelle ve yeniden derle. E-posta eki elle eklenir. Dosya paylaşımını destekleyen cihazlarda alıcıyı öğrenci seçer.

### [G05-B · İlk Kullanım ve Örnek Test Deneyimi](docs/g-series/G05-B.md)

İlk açılışta **Kitabını ekle** doğrudan kaynak seçimini açar. **Örnek soruları dene** ile süre sınırı olmadan beş özgün TYT Matematik sorusu çözebilirsin. Mevcut öğrenciler aynı çalışmaya Ayarlar → Yardım üzerinden ulaşabilir. Sonuçtan sorulara dokunarak çözümleri inceleyebilir, zorlandığın soruları Örnek Defterim’de sınıflandırabilir, PDF indirebilir ve tekrar çözebilirsin. Çıkınca veya sayfayı yenileyince örnek ilerlemesi kaybolur. İndirdiğin dosya cihazında kalır.

## Study Web

[Web planı](docs/study-web/PLAN.md), [paket durumu](docs/study-web/STATUS.md) ve [başlangıç kanıtı](docs/study-web/W00.md) bağımsız W00–W08 çalışmasını izler.

[Haftalık çalışma hedefi ve takvim](docs/study-web/W02.md), bitmiş kişisel girişimin kayıtlı yerel gününü kullanır. Profil ve Gelişim aynı isteğe bağlı 1–7 günlük hedefi düzenler.

[`todayRecommendation.ts` ve `TodayActions.tsx`](docs/study-web/W03.md), Bugün'ün önceliğini ve en fazla iki ikincil eylemi belirler. Plan görev ayrıntılarını, Profil isteğe bağlı çalışma niyetini yönetir.

[`dailyReview.ts` ve `dailyReviewStorage.ts`](docs/study-web/W04.md), mevcut G04 sırasından normal ve kısa tekrar seçeneklerini çıkarır. Üç yerel takvim günlük aradan sonra uygun sorularla kısa dönüş sunulur. İki seçenek aynı günlük hakkı kullanır.

[`sessionFeedback.ts` ve `QuestionFeedback.tsx`](docs/study-web/W05.md), serbest pratikte açık kontrolü ve oturum özeti kanıtını işler. Deneme, koç görevi ve otomatik tekrar sonuçları oturum sonunda açılır.

[W06](docs/study-web/W06.md), G03’ün aynı soru için gecikmeli kontrolünü Gelişim’de gösterir. Konu detayı doğrulanmış soru ailesi sayısını kullanır. Üç aşama doğrulanmış içerik sözleşmesini bekler.

[`weeklyReport.ts` ve `WeeklyReport.tsx`](docs/study-web/W07.md), Gelişim’deki kişisel hafta raporunu bitmiş çalışmaların kayıtlı yerel bitiş günlerinden türetir. Doğruluk payı ve paydası, geçmiş hedefler ve kişisel rekorlar ayrı görülebilir.

[Study Web kabulü](docs/study-web/WEB-KABUL.md), öğrenci ve koç akışlarının birleşik web kanıtını, içerik ve cihaz sınırlarını ve öğrenci gözlem görevlerini toplar.

### Bugün → Matematik → TYT
F01 Sayılar ve Temel Kavramlar, F02 Bölme ve Bölünebilme, F03 Rasyonel Sayılar, F04 Denklemler ve Eşitsizlikler, F05 Mutlak Değer, F06 Üslü ve Köklü İfadeler, F07 Özdeşlikler ve Çarpanlara Ayırma, F08 Oran ve Orantı, F09 Problemler, F10 Veri ve İstatistik, F11 Mantık, F12 Kümeler, F13 Fonksiyonlar, F14 Polinomlar, F15 İkinci Dereceden Denklemler, F16 Sayma ve Olasılık, F17 Açılar ve Üçgenler, F18 Üçgenlerde Eşlik ve Benzerlik, F19 Üçgenin Yardımcı Elemanları, F20 Dik Üçgen ve Trigonometri, F21 Üçgende Alan, F22 Çokgenler ve Dörtgenler, F23 Çember ve Daire, F24 Analitik Geometri ve Geometrik Dönüşümler, F25 Katı Cisimler ve Ölçme ayrı kitap olarak açılır. Her kitap 0. Formüller ve yöntemler, hazırlık, konu özeti, ders, çözülmüş örnek, sıra sende, alıştırmalar ve karma testler sırasıyla işlenir. Formüllere her zaman dönülebilir. Soru başında kalem açıktır; test cevapları değerlendirmeden önce gösterilmez.

- Kaynaklar: `src/course/books/Fxx/`, otomatik katalog: `books.ts`. 
- Soru ve ders kimlikleri sabittir; eski F01 v1 çizimleri silinmez, yeni kitaplara yanlışlıkla bağlanmaz. Yeni ilerleme ve çizimler cihazda IndexedDB ile ayrı kitap alanlarında saklanır.
- Yeni yayın için `python3 scripts/import-course.py /path/to/new.zip --verify` ve normal main push; alternatif olarak onaylı ZIP'i [course-inbox](course-inbox/README.md) dizinine koy. Build öncesi şema ve sayılar doğrulanır, katalog otomatik oluşur, GitHub Pages aynı akışta yayınlar.
- `tests/course.spec.ts` içerik, formül, kalem, test ve çevrimdışı akışları denetler.

Yayın kontrolü: `course-release.json` derlenen katalog kimliklerini gösterir. Ana giriş ve sürüm dosyası çevrimiçiyken ağı önce dener; çevrimdışında önbellekten açılır. Öğrenci ilerlemesi ve çizimler ayrı depolanır.

F17–F25 geometri kitaplarında ortak vektör şekiller ve isteğe bağlı dijital, baskı, çözüm PDF bağlantıları vardır. PDF dosyaları ilk çevrimdışı uygulama kurulumunda zorla indirilmez.
