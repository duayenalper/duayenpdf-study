# KPSS Lisans · ilk öğrenci denemesi

Bir öğrenci uygulamayı açınca ne çalışacağını anlıyor mu, soruları kendi başına çözüyor mu ve başka bir gün döndüğünde sonraki işi bulabiliyor mu? İlk kararımızı bu üç gözleme dayandıracağız.

## Deneme

Repo kökünde `python3 -m http.server 8090 --bind 127.0.0.1 --directory pilot/kpss` çalıştırıp http://127.0.0.1:8090 aç. Playwright için `npm run build && npx playwright test tests/kpss-pilot.spec.ts --project=mobile --project=desktop`. Bu dosyalar üretim derlemesine eklenmez. Study hesabı veya gerçek yedek gerektirmez.

- K01 Lisans Soru-Bankasi.json içinden F01-Q009, 010, 013, 014, 016, 018–022. Yalnız tek tam sayı yanıtlı sorular. K01 alanı ve KPSS-LIS sınav kimliği korunarak üretime taşınmalı. TYT ile aynı kaynak kodunu paylaşan soruların ilerlemesini birleştirme.
- Beş soruda dört doğrunun altında ilk turdaki yanlış ve boşları bir kez tekrarla. Bu bir pilot kuralıdır. Aynı soruya ikinci kez doğru yanıt vermeyi öğrenme kanıtı sayma. Daha sonraki ölçümde görülmemiş eşdeğer soru kullan.
- Öğrenci isteğiyle Şenol Hoca'nın İşlem Önceliği dersi açılır. Video kaynağı https://www.youtube.com/watch?v=ksOZz9hVaJk . Oynatma, zaman aralığı ve seviyeyi yayın öncesi gerçek cihazda incele. Bağlantı çalışmazsa özet ve test çalışmaya devam eder. Ana Study öğrenci video kısıtlarını değiştirme.
- Deneme cihazdaki ayrı bir localStorage anahtarını kullanır. Tek sekmede çalış. Study yedeğine girmez. Öğrenci bilgisi toplama. Kişisel veri içermeyen gözlemleri aşağıdaki formata göre elle say.

## Ürün kararı

İlk turda 5 KPSS Lisans öğrencisine yalnız “Bugünkü matematiğini çalış” de. Anlatmadan izle. Takıldıkları ilk metni, ilk beşi tamamlayıp tamamlamadıklarını ve hatırlatma olmadan 48 saat içinde ikinci çalışmayı açıp açmadıklarını kaydet. Önerilen geçiş eşiği 4 tamamlanma, 3 geri dönüş. Beş kişi pazar büyüklüğünü göstermez. Başlamıyorlarsa giriş mesajını, bitirmiyorlarsa ilk kopuşu, dönmüyorlarsa ikinci çalışmanın değerini gözden geçir.

## Study ile birleştirme sırası

1. STUDY.md S01 ile yanıtın ve geri yüklemenin güvenilirliğini doğrula. Öğrenci denemesi bu sırada yapılabilir.
2. İlk ürün işi yalnızca K01. Bugün ekranında KPSS hedefi için bir ders önerisi → konu özeti → Study ortak çözümü → Defterim → sıradaki çalışma. Tam sayı girişlerini mevcut açık uçlu akışta doğrula. Deneme kodundaki ikinci veri deposunu üretime taşıma. Kabul için yarıda kes, yeniden aç, yedekten dön ve yanlış kaydının tekil olduğunu doğrula.
3. İlgili video ve izinli PDF eklemek için tek kaynak kaydı kullan. Kaynak kimliği, konu, bağlantı veya yerel dosya, başlangıç ve bitiş, soru kimlikleri, editör kontrol tarihi ve videosuz alternatif. Browser ilk etapta bu kaydı Study'ye iletsin. Genel tarayıcı geçmişi okuma. Öğrenci oynatma kısıtını değiştirmeden önce ürün kararı al.
4. Çalışma günü ve süreyle sınırlı haftalık plan oluştur. Önce kuralı ve açıklamasını test et. Model önerileri yalnız doğrulanmış katalogdan gelsin. Geçersiz bağlantı, taşan süre ve bilinmeyen soru kimliği için güvenli varsayılan kullan. Statik sürüm model çağırmaz. İsteğe bağlı yetişkin pilotunda yalnız ikinci ipucu için bağlantı var.
5. Aynı öğrenci yolunu study-mobile/testflight dalındaki Flutter kabuğunda iOS ve Android'de doğrula. Web ve mobil dal farkını incelemeden dal birleştirme. PDF motorunu değiştirmek bu işin bağımlılığı değil.


## Kendi hesabını bağla · yalnız yetişkinlerle yerel deney

Node 22+ ile repo kökünde `node --test pilot/kpss/ai.test.mjs` (sahte sağlayıcı, harici istek yok), ardından `node pilot/kpss/server.mjs`. Aynı bilgisayarda http://localhost:8091 aç. Bu adres 8090, dosya ve canlı Study ile ilerleme paylaşmaz. Statik dosyada bağlantı görünmez. Bu sunucuyu internete açma.

1. “Kendi yapay zekânı bağla” bölümünü aç. Yetişkinsen ve soru metninin paylaşılmasını kabul ediyorsan kutuyu işaretle.
2. OpenRouter ile bağlan. Kendi hesabınla yetki ver. Harcama ve süreyi sağlayıcının ekranında kontrol et. 0,01 USD ve bir saat yalnız ön ayarlardır, sağlayıcı ekranında değiştirilebilir. Kart yükleme veya ücretli modele geçiş gerektiren bir akışla karşılaşırsan iptal edip kayıtlı ipucunu kullan.
3. Soruda “AI ipucu al” yalnız o soru metnini sabit talimatla gönderir. Öğrenci yanıtı, planı, dosyaları, Browser geçmişi ve notları istek gövdesine eklenmez. OpenRouter hesap ve bağlantı bilgilerini kendi koşullarına göre işler. Sağlayıcı kısıtı uygun uç nokta bırakmazsa kayıtlı ipucu gösterilir.
4. “Bağlantıyı kes” yerel oturumu sonlandırır. Sağlayıcı anahtarını da iptal etmek için [OpenRouter anahtarları](https://openrouter.ai/settings/keys) ekranını kullan. Yerel hizmeti kapatmak da geçici belleği temizler.

## Mimari sınırlar

- Ürün varsayılanı hesapsız ders. Bir hesap veya canlı model dersin, puanlamanın ya da ilerlemenin koşulu olamaz. Canlı yanıt metin olarak gösterilir, cevap anahtarını ve programı değiştiremez.
- İlk sağlayıcı [OpenRouter OAuth PKCE](https://openrouter.ai/docs/guides/overview/auth/oauth). Sunucu tek kullanımlık dönüş yolunu oturumla eşler. Anahtar yalnız sunucu belleğindedir. Oturum bir saat, istek sınırı on deneme. Yalnız [gpt-oss-120b:free](https://openrouter.ai/openai/gpt-oss-120b:free). Ücretli alternatif ve otomatik tekrar yok. Ücretsiz erişim garantisi yok.
- İkinci sağlayıcı geldiğinde bağlantı akışını, model izin listesini, veri gönderim politikasını ve hata davranışını ayrı tanımla. Öğrenciden genel amaçlı anahtar yapıştırmasını isteme. Web, mobil ve Browser aynı yetki durumunu tüketmeli. Gizli anahtarı WebView, PDF, yedek, URL, tarayıcı deposu veya istemci loglarına koyma.
- [OpenRouter koşulları](https://openrouter.ai/terms) 18+ gerektirir. Onay kutusu yaş doğrulaması değildir. [Gemini API koşulları](https://ai.google.dev/terms) nedeniyle karma yaş Study uygulamasında Gemini bağlantısı ve ücretsiz anahtar rehberi kapalıdır.
- Yayına geçmeden önce yetişkin kapsamı, kullanıcı yetkilendirmesi, sağlayıcı ve model koşulları, veri aktarımı, yetki iptali ve kullanıcı bazlı kotalar incelenmeli. Canlı OAuth dönüşü, model yanıtı, iptal ve mobil tarayıcıdan dönüş testi açık. Öğrenci hesabını paylaşmadan deneyin. S01 ve ana Study sürümünün durumu değişmedi.
