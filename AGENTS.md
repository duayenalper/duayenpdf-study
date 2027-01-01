# Codex çalışma rehberi
- Study Web için önce [STUDY.md](STUDY.md) içindeki etkin işi, ardından README.md ve ROADMAP.md'nin ilgili bölümlerini oku. Açık kullanıcı görevi önceliklidir. Genel “devam et” isteğinde yalnızca etkin işi al. Özel M3E ve G komutlarını kendi kuyruklarına yönlendir.
- Güncel main tabanlı görev dalında çalış. Devam eden bir görevde mevcut dalı ve açık PR'ı kontrol et. Başka projenin, iOS dalının veya sıradaki paketin kapsamını ekleme.
- Yerel/offline yaklaşımı, öğrenci verilerini ve kararlı kimlikleri koru. Mevcut PDF/OCR/optik motorunu tekrar yazma. Var olan modülleri yeniden kullan.
- İçe aktarmada şema ve referansları doğrula; geçersiz dosya mevcut veriyi değiştirmesin. Tekrar aktarım idempotent olsun. Eski yedekleri destekle.
- Mobil uyumluluk, Türkçe metin, erişilebilir etiketler ve mevcut tasarım dilini koru. Sunucu/üyelik gerektirme.
- Yeni iş için odaklı test, mevcut regresyonları ve npm run build çalıştır. Çalışmayan ortamda erişilebilen testleri yap, doğrulanamayanları bildir.
- Modül veya paket durumu değiştiyse README ve ROADMAP'i güncelle. STUDY.md'de etkin işi, kanıtı ve tek sonraki adımı güncel tut. PR'da test sonuçlarını ve kalan riski bildir. Kullanıcı onayıyla main'e aktar. Geçmişi yeniden yazma. Pages ve test durumunu ayrı kontrol et.
- Tamamlanma: kod, veri uyumluluğu, testler, rehber ve yayın durumu ayrı ayrı raporlanır. Doğrulanmayanı kesinleşmiş gibi yazma.

- Tüm yol haritası paketleri tamamlandıysa yeni özellik uydurma; mevcut durum ve doğrulanan yayın bilgilerini raporla, kullanıcının tanımladığı yeni kapsamı bekle.
- Kullanıcı tanımlı M3E görsel yol haritası: [M3E-PROGRESS.md](M3E-PROGRESS.md). Kullanıcı «sıradaki adıma geç» derse yalnızca `current` adımı uygula; kuyruğu güncelle, sonraki adımlara sıçrama.

## Paket 13 doğrulama
Öğrenci için Bugün, Program, Çöz, Gelişim, Profil; koç için Programlar, Raporlar, Profil menüsü ayrıldı. Bugün ekranında PDF/ZIP, görev özeti, günlük hedef ve aralıklı tekrar; tam görevler ve öğrenci raporu Program sekmesinde. Gelişim altında öğrenme, konu analizi, koçuma sor ve videolar; deneme geçmişi Çöz sekmesinde. Koç materyal hazırlığı ayrı akışta aynı PDF/ZIP motorunu kullanır. 320/390/1280 px Chromium çevrimdışı gezinme ve materyal kaydetme, optik ekran dönüşü ve arşiv regresyonu doğrulandı. 390×844 boş Bugün ekranı 1479 px, PDF kartı 293–474 px aralığında; önceki analizde 3775 px ana ekran, PDF kartı 1341 px başlangıcındaydı. Veri ve yedek şeması değişmedi. Fiziksel iPhone/Safari kabulü Paket 14 kapsamındadır.

## Paket 14 doğrulama
Gerçek kitapçık ve büyük PDF, bağımsız cihaz profili, WebKit otomasyonu ve fiziksel iPhone kabulü ayrı kanıtlanır. [DEVICE-ACCEPTANCE.md](DEVICE-ACCEPTANCE.md) kontrol listesi tamamlanmadan 14 kapatılmaz ve 15 başlatılmaz.


Paket 14 çevrimdışı kabulünde üretim kaynağına bağlantıyı kesen WebKit testi ile `setOffline(true)` emülasyon tanısını ayrı tut. Uygulamasız WebKit kontrolü, emülasyondaki Blob/FileReader ve yeniden yüklemeyi uygulamadan ayırır; hiçbir masaüstü koşucusu veya iOS Simulator, fiziksel uçak modu ya da AirDrop kanıtı değildir. Gerçek kitapçıkları ve telifli kırpma örneklerini depoya kaydetme.

## G serisi

Kullanıcının verdiği G paketlerinde [G-SERIES.md](G-SERIES.md) standardını ve durum tablosunu izle. Görev kapsamını sonraki paketlere genişletme.
