# Study 1.1 · TestFlight tasarım turu

Uygulama önce Flutter önizlemesini açar. Bugün → Derse başla → İşlem önceliği → beş soru → Özet → Gelişim yolunu dene. Standart yanıtlar mevcut Rust çekirdeğinde puanlanır. Ders cevapları ve işaretler bellekte kalır. Tekrar başlatınca sıfırlanır. Haftalık grafik, plan, koç, tarayıcı ve kaynak kartları tasarım örnekleridir. Gerçek hesap bağlantısı veya canlı video oynatma yoktur.

Önizleme → Çalışma alanını aç veya Profil → Mevcut Study’yi aç ile aşağıda açıklanan kayıtlı Study’ye geç. Dönmeden önce aktif denemeyi kaydet. Gerçek saklama alanı ve yedek biçimi değişmedi.

[Bağımsız tasarım modu, ekran kapsamı ve geliştirme sırası](UI.md) · [Mobil çalışma kuralları](AGENTS.md)

## İnceleme sırası

1. iPhone'da yazılar, küçük ekran, gezinme ve tek elle çalışmayı doğrula. Önizleme ile kayıtların ayrımı anlaşılır mı?
2. K01 dersini ortak girişim, yedek ve Defterim ile bağla. Tek dersin yarım kalıp geri dönmesini doğrula.
3. Plan ve Gelişim'i gerçek girişimlere bağla. Ardından kaynak tarayıcısı, video ve isteğe bağlı AI ipucu için ayrı TestFlight kontrolleri yap.
4. Öğrenci ve koç akışlarını ve gerçek cihaz kabulünü doğrulamadan genel yayına geçme.

# Duayen Study · iOS ve Android

`mobile/` ortak Flutter uygulamasıdır. Öğrenci ve koçun ana sekmelerini Flutter çizer. Kitaplık, çözüm, fasikül, plan, gelişim ve yedek ekranlarının mevcut sürümü uygulama paketindeki Study arayüzünden açılır. Dosya seçme ve dışa aktarma iOS ve Android’in sistem arayüzlerini kullanır. iOS WKWebView ve Android WebView, Study paketinin uygulama içi adresini kullanır. Dış kaynak PDF’leri Dosyalar üzerinden içeri alınabilir.

Rust çekirdeği iOS için statik XCFramework, Android için NDK ile `arm64-v8a`, `armeabi-v7a` ve `x86_64` kütüphaneleri olarak üretilir. Flutter, standart optik şıklarının puanlamasına doğrudan Dart FFI üzerinden bağlanır. Uzun ve özel şık etiketleri aynı Rust fonksiyonunu WebAssembly üzerinden kullanır. Bu sınır, diğer Duayen projelerindeki Rust paketleme yaklaşımını izler. [Duayen Rust platform sözleşmesi](https://github.com/duayenalper/map-mayhem/blob/0dc5de1fea44589f8758efa79872c8afdedaad6d/README.md)

| Alan | Mobil uygulamadaki durum |
|---|---|
| Öğrenci ve koç sekmeleri | Ortak Flutter sekmeleri, mevcut ekranların çalışma alanlarına yönlendirir. |
| PDF, ZIP, fasikül, optik, kalem ve inceleme | Tek çözüm akışı paket içinden çalışır. PDF.js, Türkçe OCR ve isteğe bağlı motor karşılaştırması korunur. |
| Puanlama | A–E optiğinde yerel Rust sonucu, özel etiketlerde aynı Rust kuralı. Boş, anahtarsız ve yanlış ayrımı korunur. |
| Saklama ve yedek | Platformun kalıcı web veri deposunda mevcut Study kayıtları. Aynı uygulama adresi sürümler arasında sabittir. Kişisel JSON ve Kitaplık arşivleri ayrı dosyalar olarak açılır. |
| Tam yerel geçiş | Soru çözme, Kitaplık, Defterim, Plan, Gelişim ve ders ekranlarının Flutter widget’larına, uygulama verisinin ortak yerel depoya ve uygun PDF işlemlerinin yerel Rust’a taşınması açık. |

PDF hazırlama, kırpma ve OCR akışı mevcut motorlarını kullanır. Duayen PDF Engine’in incelenen `4fe0c88` sürümü kaynak çözümleme, sayfa geometrisi, bölge eşleme ve içerik akışı düzeyinde API sunar. Tam PDF çizim, OCR ve soru çıkarma eşdeğerliği ayrı kabul ister. [Duayen PDF Engine P12](https://github.com/duayenalper/duayen-pdf-engine/tree/4fe0c8827a36ae411dec3e994787467939575f75)

## Derleme

Node 22, Flutter 3.38.9 ve Rust 1.85.1 kullan. `npm ci` repo kökünde bir kez çalıştırılır. Android için JDK 17, Android API 36, Build Tools 35, NDK 28.2.13676358 ve CMake 3.22.1 gerekir. iOS için Xcode kurulu macOS gerekir.

```sh
npm ci
# Android araç zincirini kurduktan sonra
rustup target add --toolchain 1.85.1 aarch64-linux-android armv7-linux-androideabi x86_64-linux-android
mobile/scripts/build_mobile.sh android-debug   # Kurulabilir test APK’sı
mobile/scripts/build_mobile.sh android-aab    # Android App Bundle
# macOS’ta
rustup target add --toolchain 1.85.1 aarch64-apple-ios aarch64-apple-ios-sim x86_64-apple-ios
mobile/scripts/build_mobile.sh ios             # İmzasız fiziksel iOS derlemesi
mobile/scripts/build_mobile.sh ipa             # İmzalı iOS arşivi
```

Komutlar Study içeriğini yeniden paketler, hedefin Rust kütüphanesini derler ve Flutter paketini üretir. Android APK yolu `mobile/build/app/outputs/flutter-apk/`, AAB yolu `mobile/build/app/outputs/bundle/release/` altındadır. İki mağaza hedefinin uygulama kimliği `com.duayenalper.study`. Android mağaza anahtarı `STUDY_ANDROID_KEYSTORE`, `STUDY_ANDROID_STORE_PASSWORD`, `STUDY_ANDROID_KEY_ALIAS` ve `STUDY_ANDROID_KEY_PASSWORD` ile sağlanır. Anahtar yokken release derleme imzasızdır. iOS IPA için yetkili Apple hesabı ve provisioning gerekir. Mağaza yapısı son yayımlanandan yüksek bir `--build-number` kullanır.

`Duayen Study mobile build` GitHub Actions işi elle çalıştırıldığında Android test APK’sı, imzasız Android AAB ve imzasız iOS derlemesi üretir. Mağaza dağıtımı ayrı bir işlemdir.

## Doğrulama

```sh
cd mobile/rust
cargo test --locked
cargo build --locked --release
cd ../..
node mobile/scripts/prepare_bundle.mjs
(cd mobile && flutter analyze && flutter test)
STUDY_CORE_LIBRARY="$PWD/mobile/rust/target/release/libduayen_study_core.so" \
  npm exec -- playwright test --config=mobile/playwright.config.ts --project=chromium
```

Bu test komutu Linux’ta gerçek Rust FFI çekirdeğini ve uygulamayla aynı paket içi Dart sunucusunu kullanır. macOS’ta `.so` yerine `.dylib` yolu verilir. `--project=webkit` ayrı tarayıcı motoru kontrolüdür. Android ve iPhone’da ilk çevrimdışı açılış, Dosyalar’dan PDF/ZIP açma, yarım deneme ve kalemin süreç kapandıktan sonra dönmesi, dosya paylaşımı, aynı yedeği iki kez yükleme ve sürüm yükseltme ayrı kabul edilir. [Cihaz kontrol listesi](../DEVICE-ACCEPTANCE.md)

Yerel kabulde gerçek Rust FFI ile 12 Chromium, 2 Rust ve 2 Flutter testi geçti. Android test APK’sının imzası, paket kimliği ve üç mimarideki Rust çalıştırılabilir kodu doğrulandı. İmzasız release AAB de üretildi ve paket içindeki üç Rust kütüphanesi ile Study manifesti doğrulandı. Bağlı Android cihazı ve Apple Xcode bulunmadığı için fiziksel ve iOS derleme kabulü açık. Bu koşuda Linux WebKit konteyneri disk alanı nedeniyle başlatılamadı.
