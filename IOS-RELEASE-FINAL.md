# Duayen Study iOS 1.0.0 yayın teslimi

## Nihai durum

**READY_WITH_MANUAL_STEPS** · 12 Aralık 2026

Apple Distribution imzalı App Store IPA’sı yerelde oluşturuldu ve doğrulandı. Fiziksel iPhone kabulü, App Store Connect kaydı ve canlı destek/gizlilik adresleri yayın öncesinde tamamlanacak.

## Önemli değişiklikler

- Duayen Study markası, Türkçe uygulama kimliği, iPhone ikonu ve açılış ekranı hazırlandı. React, TypeScript ve Vite kaynakları ile yerel veri ve dosya biçimleri ortak kullanılıyor.
- Capacitor iOS paketi PDF.js işleyicisini, PDF fontlarını ve CMap dosyalarını, Tesseract WASM çekirdeğini ve Türkçe OCR modelini içeriyor. Web derlemesi, GitHub Pages alt yolu, özel alan adı kök derlemesi ve PWA Service Worker akışı ayrı çalışıyor.
- PDF, ZIP, program ve rapor seçimi iOS Dosyalar ile çalışıyor. Dışa aktarım için Dosyalar ve iOS paylaşım menüsü kullanılıyor. Büyük dışa aktarımlar köprüde parçalara ayrılıyor. Kişisel yedek doğrulaması mevcut tam yüzey çizimlerini ve eski çizimleri kabul ediyor. Geçici dosyalar işlem ve sonraki açılış sırasında temizleniyor. Programdaki YouTube videoları için iOS oynatıcı ve YouTube’a geçiş mevcut.

## T01–T06

- **T01 — PASS.** TypeScript, web üretim, özel alan adı Vite kökü, iOS web paketi, Capacitor senkronizasyonu ve Xcode Release derlendi. Chromium smoke 390 ve 1280 pikselde geçti. Dört WebKit üretim/origin testi, iki web video testi ve iki marka/odak sayacı testi geçti.
- **T02 — PASS.** iPhone 13 simülatöründe özgün metin PDF’sinden 8, taranmış PDF’den Türkçe OCR ile 2 soru çıkarıldı. Optik, soru görseli ve dokunmatik kalem kullanıldı. Aynı özgün metin PDF’sinin 8 cevap anahtarı web motorunda eşleşti. iOS üretim paketinin WebKit OCR testinde dış HTTP(S) isteği görülmedi.
- **T03 — PENDING_DEVICE.** iPhone 13 simülatöründe arka plandan dönüş ve uygulamanın kapatılıp açılması sonrası kayıtlı cevap doğrulandı. WebKit’te PWA kaynağı kesikken yerel tarama ve kayıt testi geçti. Gerçek uçak modu ve ekran kilidi fiziksel iPhone’da bekliyor.
- **T04 — **PASS.** iPhone 13 simülatöründe ZIP ve .duayenplan içe aktarıldı, iOS paylaşım menüsü açıldı ve çizim içeren kişisel JSON yedeği Dosyalar’a yazılıp sistem seçicisinden geri yüklendi. Aynı cihazdaki mevcut kayıtlar korundu. Koç moduna geçiş ve program formu klavyesi çalıştı. Web’de iki odaklı yedek testi, eski ve yeni kalem koordinatlarını ve yeni profilde geri yüklemeyi doğruladı.**
- **T05 — PENDING_DEVICE.** iPhone 13 simülatöründe dikey/yatay optik, dokunmatik kalem ve alt gezinme kullanıldı. 100 sayfalık sentetik `scale-100.pdf` (91.153 bayt) deneme hazırlama ekranına ulaştı. Koç formunun klavyesi simülatörde kullanıldı. Fiziksel iPhone’da ekran kilidi, dokunma ve bellek baskısı kabulü bekliyor.
- **T06 — PASS.** Xcode Release arşivi ve App Store dışa aktarımı geçti. IPA; Apple Distribution imzası, App Store dağıtım profili, uygulama adı, ikon, Türkçe dil, iPhone ailesi, sürüm, bundle ID ve uygulama/SDK gizlilik manifestoları bakımından kontrol edildi. Uygulama hedefi kamera, mikrofon, fotoğraf, konum veya kişi izni talebi eklemiyor.

## Ortam ve kimlik

- macOS 15.6.1, Node 22.18.0, Capacitor 8.7.1, Xcode 26.3 (17C529), iOS SDK 26.2. iPhone 13 ve iPhone 17 Pro simülatörleri iOS 26.2 çalıştırdı. Fiziksel iPhone bağlı değildi.
- **Duayen Study · 1.0.0 (1) · `com.duayenalper.study` · iPhone · iOS 17.4+.** Asgari iOS sürümü mevcut PDF.js’in kullandığı WebKit JavaScript API’sine göre seçildi. App Store birincil dili Türkçe, kategorisi Eğitim ve fiyatı ücretsiz. [WebKit 17.4 sürüm notları](https://webkit.org/blog/15063/webkit-features-in-safari-17-4/) · [Apple SDK koşulları](https://developer.apple.com/support/upcoming-requirements/).
- Dal `ios-release/study-v1`. Arşivlenen uygulamanın kaynak commit’i `a24b54a9f7e0ab55901263e17709f2dda925bdda`.

## Çıktılar

Aşağıdaki yerel yollar depo köküne göredir.

- Web üretim `dist/`. iOS web üretim `dist-ios/`. Xcode projesi `ios/App/App.xcodeproj`.
- Simülatör Release `../ios-simulator/Build/Products/Release-iphonesimulator/App.app`.
- İmzalı Xcode arşivi `../Duayen-Study-AppStore.xcarchive`.
- App Store IPA `../../outputs/Duayen-Study-1.0.0-build-1.ipa`. SHA-256 `6c2b919804de8d2f07205f2e232e8e9affb4c17dc650ba5ce0510b3fd1e15cc2`.
- [App Store materyalleri](ios-release/app-store/) altında açıklama, alt başlık, anahtar kelimeler ve tanıtım metni `metadata.md` içinde. Aynı dizinde inceleme notları, web uyumlu gizlilik ve destek sayfaları, veri beyanı taslağı, yaş derecelendirmesi, özgün `ornek-deneme.pdf` ve kısa fiziksel kayıt senaryosu bulunuyor.
- [Mağaza ekran görüntüleri](ios-release/app-store/screenshots/) iPhone 17 Pro Release uygulamasından alındı. PDF hazırlama ve optik/kalem ekranları 1206 × 2622 piksel. [Apple ekran görüntüsü boyutları](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/).

## Açık yayın koşulları ve sabah yapılacaklar

1. **Fiziksel iPhone.** Xcode’da `App` şemasını bağlı iPhone 13’te Apple Developer takımıyla çalıştır. Dosyalar’a alınmış örnek ve taramayla uçak modu, kalem/optik, kilit/yeniden açma ve verinin korunmasını kontrol et. Aynı oturumda 100 sayfalık PDF, klavye, native paylaşım ve isteğe bağlı YouTube oynatmasını dene. İnceleme ekibi kayıt isterse [45–60 saniyelik senaryoyu](ios-release/app-store/recording.md) uygula.
2. **Canlı destek ve gizlilik.** `public/privacy.html`, `public/support.html` ve örnek PDF’leri seçilen HTTPS barındırmasına koy. Mevcut GitHub Pages alanı `pdf.duayenalper.com`. Hedef `study.duayenalper.com` için DNS’de `study` CNAME → `duayenalper.github.io` ve Pages özel alan ayarı gerekiyorsa geçişi planla. Eski web adresinden taşınacak tarayıcı verisi için önce JSON yedeği al. Repo yeniden adlandırma, mevcut alanın yönlendirmesi ve portföy bağlantıları canlı geçişe bırakıldı. [GitHub Pages özel alan ayarı](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).
3. **App Store Connect.** `com.duayenalper.study` ile uygulama kaydını oluştur veya mevcut kaydı aç. `1.0.0 (1)` numarasının kullanılabilirliğini doğrula. Eğitim, ücretsiz ve Türkçe seçimlerini, ekran görüntülerini ve inceleme notlarını gir. YouTube ve destek iletişiminin gerçek üçüncü taraf veri işleyişini doğrulayıp [App Privacy taslağını](ios-release/app-store/app-privacy.md) ve [yaş derecelendirmesini](ios-release/app-store/age-rating.md) tamamla.
4. **Yükleme.** Doğrulanan IPA’yı Transporter ile App Store Connect’e yükle veya Xcode Organizer’da imzalı arşivi seçip yükle. App Store Connect kaydı ve önceki build numaraları bu oturumda doğrulanamadı. Fiziksel cihaz kontrolü, DNS/portföy değişiklikleri, TestFlight ve App Review gönderimi bekliyor.
