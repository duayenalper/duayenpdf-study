# Gelecek fazlar · tasarım sözleşmesi

İçerik pilotu ancak çevrimdışı web ve ayrıca istenen iOS/cihaz fazından sonra gelir. Şimdilik bağlantı, kart, “yakında”, boş sekme, şema göçü, paket, gerçek içerik veya açık özellik bayrağı oluşturulmaz. W06 için saf veri sınırı ve üretim dışı test örnekleri istisnadır.

| Kapsam | Giriş ve geri dönüş |
|---|---|
| ST06 Konu yolu | Gelişim > Konular > seçilen konu. Sıralı öneri ve serbest seçim. Geri dönünce önceki filtre korunur. Bugün yalnız gerçek içerik varsa mevcut öneri alanını kullanır. |
| ST07 Mikro ders | Konu detayı > Özü > çözümlü örnek > bağımsız pratik. Atla ve kaldığın yere dön. Öğrenci PDF'sinden otomatik konu üretilmez. |
| ST10 Yanlış açıklaması | Kontrol edilmiş pratik veya sınav sonu incelemede sonuç altında. Doğrulanmış soru sürümü ve seçeneğe özgü açıklama gerekir. Öğrenci hata beyanı korunur. Kapanış aynı incelemeye döner. |
| ST11 İpucu | Serbest pratik soru araçları > ipucu 1 > ipucu 2 > çözüm. Yardım zamanı girişim ve soru düzeyinde tutulur, bağımsız kanıtı etkiler. Aynı soruya dönülür. Denemede bulunmaz. |

İçerik sözleşmesi kaynak+sürüm, doğrulanmış konu kimliği, soru+aile kimliği, aşama, cevap sürümü, doğrulama durumu, açıklama/ipuçları, yardım zamanı ve başlangıç ekranına dönüşü kapsar. İlk adaylar işlem önceliği, pozitif-negatif ve tek-çift sayılardır. Bu alanlar yoksa kişisel PDF normal çalışır.

iOS açılırsa web/native özellik farkı ve yerel veri uyumu önce incelenir. Safari, ana ekran PWA ve native depoları ayrı doğrulanır. Fiziksel cihaz, uçak modu, yedek, paylaşım ve sürüm yükseltme ayrı testlerdir. App Store gönderimi için ayrıca yetki gerekir. ST21–25 ve yerel widget son fazda kalır.

Study tam Browser, WKWebView kabuğu, adres çubuğu, arama, sekme, geçmiş, filtre motoru, Rust Shield, EasyList, Network.json veya hazır statik tarayıcı kütüphanesi içermez. Mevcut atamalar W01 sınırında. İleride açık gereksinimle yalnız atanmış kimlik alan isteğe bağlı adaptör değerlendirilebilir. Adaptör kaldırıldığında tüm Study temel testleri geçer. Kaynak, lisans, sürüm, boyut, güncelleme sahibi, ağ davranışı ve geri alma testi doğrulanmadan bağımlılık taşınmaz. Kaynak Browser bağımlılıklarının yeniden yazılması kapsam dışıdır.
