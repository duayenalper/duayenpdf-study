# Study Web · Buradan başla

**Etkin iş S01 — Öğrencinin işaretlediği cevap, uygulamadan çıkınca ve temiz profile yedek yükleyince korunuyor mu?**

Durum **açık**. Web için aynı anda bir iş yürüt. Bu iş bitene kadar yeni ekran veya paket açma. Açık ürün taleplerini [yol haritasında](ROADMAP.md) tut. “Study’ye devam et” bu dosyadaki etkin işi ifade eder.

Ürün hedefi ve ilk öğrenci denemesi [KPSS Lisans pilotunda](pilot/kpss/README.md). S01 bu akışın veri güvenilirliği adımıdır. Öğrenci gözlemi paralel yapılabilir.

## Eldeki kanıt

[25 Aralık 2026 · 38e6411 · test günlüğü](https://github.com/duayenalper/duayenpdf-study/actions/runs/51799979459/job/160140708848) — Playwright regresyon adımında 398 geçti, 1 atlandı, 26 başarısız sonuç var. Aynı 13 senaryo hem mobile hem desktop projelerinde kaldı. [Pages yayını](https://github.com/duayenalper/duayenpdf-study/actions/runs/51799979459) başarılı. Sonraki test adımlarını geçmiş sayma. Bu sayılar başlangıç ölçümüdür. Çalışırken son main ve PR koşularını yeniden kontrol et.

## S01 nasıl yapılır?

1. [reliability](tests/reliability.spec.ts) ve [storage](tests/storage.spec.ts) testlerini çalıştır. İlk hata, beklenen davranış ve gerçekten ulaşılan ekranı kaydet. Test verisi olarak repodaki örnek PDF'yi kullan.
2. Üç senaryoda eski PDF dosya alanı bekleniyor. [singlePdf](tests/helpers.ts) ve [ortak çözüm testindeki](tests/unified-solving.spec.ts) Kitaplık yoluyla karşılaştır. Aynı kullanıcı davranışını kapsıyorsa mevcut yardımcıyı kullan. Sonraki adımlardaki hataları da incele. Veri kaybı gözlersen en küçük tekrar üretimiyle ürün hatasını düzelt.
3. Yedek indirilmeden önce B işaretini kaydet. Temiz profilde geri yükledikten sonra aynı sorudaki B yanıtını doğrula. Sadece başarı bildirimi yeterli değil. İki sekme, çakışma, eski yedek ve yazma kapsamı kontrollerini koru. Test atlama, süre uzatma veya beklenti gevşetme ile kapatma.
4. Her iki Chromium profilinde odak testleri ve temel öğrenci akışını geçir. Tam regresyonda ek başarısızlıkları incele. S01 dışındaki eski sorunları sonuçta ayrı belirt. Fiziksel test gerektiren [Paket 14](DEVICE-ACCEPTANCE.md) açık kalır.

## Komutlar

Node 22+, Python 3. Temiz bir Cloud ortamında bir kez `npm ci` ve `npx playwright install --with-deps chromium webkit` çalıştır. 3000 portunda eski bir preview açık bırakma.

| Komut | Kapsam |
|---|---|
| `npm run study:restore` | Derleme, yedek, depolama ve eşzamanlı sekmeler |
| `npm run study:check` | Derleme, PDF, Kitaplık, fasikül, çevrimdışı kullanım, Defterim ve ilerleme |
| `npm test -- --reporter=list` | Güncel derlemede tam Playwright koşusu |
| `npm run study:report -- /tmp/study.log` | Tek bir list çıktısı veya Actions test günlüğü. Profil tekrarlarını gruplar. Test çalıştırmaz. |

Rapor komutu başarısız, kesilmiş veya kararsız testlerde 1, okunamayan özette 2 döner. Atlananları ayrıca değerlendir. Tam CI için [Pages iş akışını](.github/workflows/pages.yml) kontrol et. Yerelde test edilen çıktıyı yayın kanıtı olarak kullanma.

## Oturum kapanışı

Değişiklikleri veri uyumu ve çevrimdışı davranış açısından tekrar incele. PR'a değişen davranışı, çalıştırılan komutları, önceki ve yeni başarısız senaryoları, doğrulanmayanları ve yayın durumunu yaz. Özel PDF, öğrenci yedeği veya ham günlüğü commit etme.

İş açıksa bu sayfadaki ilk adımı kalan en küçük işle değiştir. Kapanırsa kanıt bağlantısını ROADMAP'e taşı ve burada tek bir iş bırak. İlk aday öğrenci gözlemlerine göre K01’in ortak çözüm ve Defterim akışına bağlanmasıdır. Rapor aktarımı hatasını kaybetmeden ayrı takip et.
