# Study 1.1 · tasarım kapsamı

İlk tasarım turu incelemede. Kullanıcı onayı henüz yok. Bu liste konuşulan öğrenci akışını sabitler. Görsel kararlar tasarım turunda, davranış değişiklikleri ayrı mühendislik işinde değerlendirilir.

| Alan | Bu turdaki etkileşim | Henüz bağlanmayan durum |
|---|---|---|
| Bugün | Dersi başlat, sürdür, koç önerisine bak | Gerçek günlük hedef, boş gün |
| Dersler | K01, konu sırası ve kaynak kartları | Diğer dersler, içerik yükleme hatası |
| Çöz | Örnek anlatım, beş soru, boş geç, işaretle, özet | Gerçek video ile eşzamanlı çözüm, kalem |
| Defterim | Yanlış ve işaretli sorular, boş liste | Kalıcı tekrar programı |
| Plan | Yedi gün arasında seçim | Gerçek görev, kaçırılan gün, taşıma |
| Gelişim | Oturum sonucu ve örnek grafik | Kalıcı geçmiş, ilk kullanım |
| Profil ve koç | Hedef, örnek öneri, eski Study geçişi | Yetkilendirme, bağlantı hatası ve kota |
| Kaynaklar | Video ve PDF örnekleri, eski çalışma alanı | Tarayıcıdan aktarım, çevrimdışı alternatif |

## Tasarım turu

Repo kökünde Flutter 3.38.9 ile `bash mobile/design.sh empty`, `partial` veya `complete` kullan. Komut ayrı geçici web projesi açar. İlk durumda cevap yok, ikincide bir yanlış ve işaret, üçüncüde tüm sorular yanıtlıdır. Oturumu kapatınca örnekler silinir. Gerçek cihaz kayıtları, API anahtarı ve Rust kütüphanesi gerekmez.

Her ekranı küçük telefon, iPhone ve tablet genişliğinde incele. Birincil eylem, geri dönüş, boş durum ve eksik bağlantı anlaşılır mı? Onaylanan ekranın referansını ve kararını burada kaydet. Sonraki fikirleri aşağıya ekle. Mevcut sürümde veri kaybı, erişilemeyen birincil eylem ve puan hatası önceliklidir.

## Mühendislik sırası

1. Oturum sözleşmesi, doğru ve yanlış, boş, yer imi, bağımsız testler. Bu değişiklik.
2. K01 için sınav, bölüm, soru ve girişim kimlikleriyle saklama adaptörü. Yarım testten dönüş, bozuk yedekten korunma ve çift aktarım testi. Eski kayıtları sürdür.
3. Gerçek veriyi aynı sözleşmeye bağla. Defterim ve özetin aynı girişimi gösterdiğini doğrula.
4. Gerçek Plan ve Gelişim, ardından kaynak aktarımı ve isteğe bağlı AI. Her aşamayı ayrı doğrula.

## Sonraki fikirler

Yeni fikir gelince öğrenci ihtiyacını, etkilenen ekranı ve kabul ölçütünü yaz. Bir sonraki tasarım turunda ele al.
