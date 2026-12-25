# Duayen Study · Flutter + Rust iOS

Bu hedef iPhone ve iPad içindir. Flutter uygulama yaşam döngüsünü ve iOS görünümünü yönetir. Study’nin mevcut ekranları ve veritabanı kuralları uygulama paketi içindeki WKWebView’de çalışır. Flutter’ın açtığı, sabit adresli loopback sunucu yalnızca uygulamayla birlikte derlenen dosyaları verir. Mevcut arayüzü Flutter widget’larına taşıma işi bu hedefte aşamalı ilerler.

Uygulama içi gezinme Study paketinin adresiyle sınırlıdır. OGM gibi dış kaynaklardan alınan PDF’ler Dosyalar üzerinden içe aktarılır.

Rust modülünün ilk bağlantısı cevap puanlamasıdır. Aynı Rust fonksiyonu girişim sonucuna ve soru etkinliğine doğru, yanlış veya anahtarsız yanıt sınıfını verir. Modül uygulamayla birlikte derlenir ve ilk ekrandan önce yüklenir. PDF.js, mevcut Rust/Go motor karşılaştırması ve Türkçe OCR pakete dahildir. OCR ilk açılıştan itibaren yerel çalışır.

| Akış | Bu hedefte kullanılan bileşen |
|---|---|
| Bugün, Kitaplık, Defterim, Plan, Gelişim, Profil | Study’nin mevcut ortak ekranları ve koç/öğrenci ayrımı |
| PDF/ZIP, fasikül, optik, kalem, minik optik, soru inceleme | Aynı uygulama içi çözüm akışı. PDF hazırlama ve görseller mevcut motorlardan gelir. |
| Sonuç, yanlış havuzu ve kişisel etkinlik | Ortak Study kuralları, cevap karşılaştırmasında Rust WebAssembly |
| Kitaplık arşivi, kişisel yedek ve dosya çıktıları | Study’nin mevcut dosya biçimleri. iOS platform görünümü yerel indirme için paylaşım sayfasını açar. |
| Veri deposu | WKWebView’in kalıcı deposu. Adres ve port sürümler arasında sabit tutulur. Safari ve eski SwiftUI deposundan geçiş, dosya aktarımı ve cihaz testi ayrı değerlendirilir. |

## iOS derlemesi

Node 22, Flutter 3.38.9 ve Rust 1.85.1 kullanılır. Xcode iOS derlemesi macOS gerekir. Repo kökünde:

```sh
npm ci
node ios-flutter/scripts/prepare_bundle.mjs
cd ios-flutter
flutter pub get --enforce-lockfile
flutter analyze
flutter test
flutter build ios --release --no-codesign
```

Yeni bir Study sürümünde aynı paket hazırlama komutunu çalıştırıp iOS sürümünü derle. Bu yol `npm run build` ile üretilen web `dist/` klasöründen ayrı çalışır. Uygulama kimliği `com.duayenalper.study`. Geliştirme için `flutter run -d <cihaz>` kullanılabilir. Mağaza sürümünde Flutter `--build-number` değeri App Store Connect’teki son yapıdan büyük olmalı. İmzalı arşiv için provisioning ve yetkili bir Apple hesabı gerekir. `Duayen Study iOS build` iş akışı imzasız Xcode derlemesi içindir.

## Doğrulama

```sh
cd ios-flutter/rust
cargo test --locked
cd ../..
npm exec -- playwright test --config=ios-flutter/playwright.config.ts --project=chromium
```

Playwright, iOS paketindeki aynı dosyaları ve aynı Dart sunucusunu kullanır. `--project=webkit` tarayıcı motoru tanısı sağlar. Fiziksel cihaz kabulünde ilk çevrimdışı açılışı, Dosyalar’dan PDF/ZIP okumayı, kalem ve yarım denemenin süreç kapandıktan sonra geri gelmesini, yerel paylaşım ekranını, çift yedek yüklemesini ve aynı kimlikle sürüm yükseltince verilerin açılmasını ayrı doğrula. [Cihaz kontrol listesi](../DEVICE-ACCEPTANCE.md)

İlk doğrulamada paketin 10 Chromium ve 2 Linux WebKit testi geçti. Web üretim derlemesinin 20 mobil/masaüstü regresyonu geçti. Linux koşucusunda iOS için Xcode derlemesi yapılamadı. Yerel paylaşım ve yükseltme kabulü iPhone’da bekliyor.
