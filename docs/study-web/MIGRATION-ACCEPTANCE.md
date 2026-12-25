# Flutter + Rust · veri taşıma kabulü

Sentetik kayıtları önce mevcut web sürümünden üret. Aynı dosyaları yeni uygulama üzerinde doğrula. Fiziksel Safari, ana ekran PWA ve native uygulama ayrı depolama alanlarıyla sınanır.

| Veri | Geçiş ölçütü | Mevcut web kanıtı |
|---|---|---|
| Denemeler ve sonuçlar | Kalıcı deneme, banka ve soru kimlikleri, soru sırası, cevap anahtarı, ilk ve son işaret, eminlik ve kalem çizgileri korunur. Yarım çalışma aynı sorudan açılır. | `tests/course-focus-backup.spec.ts`, `tests/study-web-acceptance.spec.ts`, `tests/unified-solving.spec.ts` |
| Boşlar ve puanlama | İşaretlenmemiş soru sonuç ekranında boş görünür. Açık boş, atlanan soru, anahtarsız işaret ve şüpheli doğru ayrı anlamlarını korur. Yarım oturum başarıya eklenmez. | `tests/study-web-acceptance.spec.ts`, `tests/unified-solving.spec.ts` |
| Tekrar ve yerel takvim | Bir güne tek otomatik oturum kaydedilir. Kaynak sırası, oturum kimliği ve bitiş günü korunur. Arşivli soru kendiliğinden açılmaz. | `tests/daily-return.spec.ts`, `tests/study-web-acceptance.spec.ts` |
| Fasikül ve odak | Yarım fasikül konumu, işaretler, çizimler ve odak oturumları aynı kimliklerle döner. Farklı saat diliminde kayıtlı yerel gün korunur. | `tests/course-focus-backup.spec.ts` |
| Kitaplık | Orijinal PDF baytları, kaynak kimlikleri, okuma konumu, kitap yer imleri ve kitap üzerindeki çizimler ayrı Kitaplık arşiviyle taşınır. Kişisel JSON ile birlikte doğrulanır. | `tests/course-focus-backup.spec.ts` PDF baytlarını, ikinci sayfadaki okuma konumunu, yer imini ve çizimin tek kopyasını iki yüklemeden sonra sınar. Dosyalar üzerinden aktarım için [cihaz kabulü](../../DEVICE-ACCEPTANCE.md). |

## Tekrar üretme

```sh
npm run build
npm test -- tests/daily-return.spec.ts tests/course-focus-backup.spec.ts tests/study-web-acceptance.spec.ts tests/unified-solving.spec.ts --project=mobile --project=desktop
```

Yedeği temiz profilde iki kez aç. Denemeleri, çizimleri, sonuçları, arşivi ve odak kayıtlarını dışa aktararak karşılaştır. Bozuk dosyayı reddettikten sonra aynı karşılaştırmayı yap. Gerçek cihazda ekran kilidi, kapatıp açma, servis çalışanı güncellemesi ve çevrimdışı dönüşü ayrıca kaydet. Taşıma ve geri dönüşten önce iki arşivi de dışa aktar ve temiz profilde açıldığını doğrula.

Bu kontrol, mevcut web sürümünün davranışını sabitler. Flutter + Rust ve fiziksel iPhone kabulü hedef ortamda ayrıca çalıştırılır.
