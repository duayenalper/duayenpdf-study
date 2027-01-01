# Study mobil geliştirme

Önce [ekran kapsamını](UI.md) oku. Mobil deneylerin ortak tabanı Study mobil dalıdır. Mevcut web paketlerine, öğrenci verilerine ve kimliklere dokunma.

- Görsel görevde study-ui/ altında dal aç. study_preview.dart ve design/ ile çalış. Yerleşim, renk, tipografi, hareket ve erişilebilirlik serbest. Ders kuralları, veri saklama, FFI ve API çağrılarını ekrana ekleme.
- Altyapı görevinde study-core/ altında dal aç. lesson/session.dart, veri adaptörleri veya Rust üzerinde tek davranış değiştir. Kullanıcı istemeden yerleşim, menü ve akış değiştirme. Önce hatayı gösteren veya kabulü tanımlayan test ekle.
- lesson/contract.dart iki tarafın sınırı. Gereken alan eksikse örnek veri, hata ve uyumluluk testiyle birlikte ayrı study-check/ değişikliği öner. Ekranlara veri deposunu veya Rust nesnesini doğrudan verme.
- Her değişiklikte kapsamı, testleri, kalan cihaz riskini raporla. Sadece açık yayın talebi ile TestFlight dalına aktar. Bu dala gönderim imzalama bilgileri mevcutsa yükleme tetikler.
