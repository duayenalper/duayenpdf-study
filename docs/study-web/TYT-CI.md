# Study · TYT yayını ve CI bakımı

Başlangıç uzak `main` ve aktif Pages sürümü `c1a00f1d7c52536bdaa2ac097b68eaec7e21dd4e`. Çalışma dalı `study-web/tyt-ci`. Kilit dosyasının SHA-256 değeri `eb5ed96921724abf08950e814c44d10b7776344eac1c83830aa0f28022b80bd1`. [Canlı web](https://pdf.duayenalper.com/) · [Son Pages dağıtımı](https://github.com/duayenalper/duayenpdf-study/actions/runs/49994319411).

## Bulunan sorunlar ve düzeltme

| Bulgu | Değişiklik |
|---|---|
| İlk TYT commiti `438bc66` ve sonraki `c1a00f1`, Node 22’de `tests/course.spec.ts` içindeki doğrudan `parts.json` içe aktarımında `needs an import attribute of "type: json"` ile kaldı. Playwright test toplamayı bitiremedi. W08’de aynı iş testleri çalıştırmış ve 24 vaka başarısız olmuştu. | Test, aynı JSON’u `import.meta.url` üzerinden Node dosya API’siyle okuyor. 60 parça, 179 sıralı örnek, çözüm ve görsel kimliği beklentileri korunuyor. [İlk TYT CI](https://github.com/duayenalper/duayenpdf-study/actions/runs/49990077430/job/154091333159) · [Son TYT CI](https://github.com/duayenalper/duayenpdf-study/actions/runs/49994319411/job/154105201642) · [W08 CI](https://github.com/duayenalper/duayenpdf-study/actions/runs/49971325172/job/154030030294). |
| Canlıda 320×640 ekranda örnek düğmesi y=673–717 konumundaydı. W08’in aynı boyuttaki ekranında düğme ilk ekrandaydı. TYT ders rafı Bugün’ün ana eylemlerinden önce eklenmişti. | Ders rafı ana ve ikincil çalışma eylemlerinin altına taşındı. Yeni test, YKS hedefinde hem kitap hem örnek düğmesinin 320×640 ekranda alt menünün üstünde kaldığını ve dersler bölgesine erişildiğini denetliyor. [W08 dar ekran kontrolleri](W08.md). |

## Doğrulama komutları

- `npm run build`, `node --experimental-strip-types scripts/key-unit.mjs`, `node --experimental-strip-types scripts/pdf-detection-unit.mjs`.
- `npm test -- --grep-invert "otomatik çevrimdışı OCR" --fully-parallel --workers=12` ile CI regresyon kapsamı. Test çalıştırıcısını açan JSON düzeltmesi bu koşuya dahil. Son arayüz değişikliği ayrı üretim çıktısında doğrulanır.
- Son üretim çıktısıyla `npm test -- tests/course.spec.ts tests/today-recommendation.spec.ts tests/study-web-acceptance.spec.ts tests/acceptance.spec.ts --fully-parallel --workers=4`, `npm run test:smoke` ve `node scripts/origin-outage.mjs`.

Son üretim derlemesi geçti. Odaklı koşuda 26 test geçti, atlama veya hata olmadı. Anahtar ve PDF algılama birimleri, 390/1280 px smoke ve ayrı Chromium kaynak kesintisi kontrolü geçti. W08 A/B senaryoları PDF/optik, kişisel rapor, yedek ve gerçek kaynak kesintisini de kapsadı.

JSON düzeltmesinin ardından CI filtresiyle yerel geniş koşu 382 vaka topladı. 357 geçti, 24 kaldı, mevcut mobil yatay menü koşulu 1 vaka atladı. Dört WebKit vakası geçti. W08’in GitHub koşusuyla karşılaştırıldığında 24 vakanın proje, dosya, başlık ve hata ayrıntısı eşleşti. Eski seçici, beklenen koç raporu sonucu, v1 göç düğme sayısı ve eski tasarım beklentileri bu bakımın dışında kaldı. [24 vakanın karşılaştırması](evidence/tyt-ci/regression-comparison.tsv).

Canlı sentetik kontrolde varsayılan kalem ve çözüm açılırken çizim yüzeyinin boyutunun korunması doğrulandı. Son yerel derlemede 320×640 ekranın örnek düğmesi y=488’de bitiyor, alt menü y=571’de başlıyor. Yerel kaynak bağlantıları kapatılıp önbelleksiz yolun reddedildiği doğrulandıktan sonra yeni sekme servis çalışanından açıldı. TYT ilk kez açıldı, dokunarak şık seçildi, çizim yapıldı ve yenilemeden sonra Örnek 4 tek çizgiyle geri geldi. [Canlı ölçümler](evidence/tyt-ci/live.jsonl) · [Çevrimdışı TYT kanıtı](evidence/tyt-ci/course-origin.jsonl).

## Veri ve yayın sınırı

İlerleme, çizim, anahtar, yedek, servis çalışanı davranışı ve bağımlılık kilidi mevcut biçimlerini korur. Bu iş sürümlü veri göçü gerektirmez. G ve Study Web paket durumları kendi tablolarındadır. `git revert <bakım SHA>` iki bakım değişikliğini geri alır. Bulgular yerel dalda teslim edilir. Canlı sürüm hâlâ başlangıç commitini kullanır.
