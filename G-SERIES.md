# Duayen Study — G serisi geliştirme standardı

duayenalper/duayenpdf-study · main · https://pdf.duayenalper.com

## Kapsam ve ürün

Yalnızca kullanıcının verdiği paketi gerçekleştir. Sonrakini kendiliğinden başlatma. Önce güncel main ve çalışma ağacını, AGENTS.md, README.md, ROADMAP.md, bu belgeyi, ilgili modülleri ve canlı sürümü incele. Mevcut yeteneklerle eksikleri ayır. Öğrenci verilerini, kullanıcının değişikliklerini, önceki talimatları ve geçmiş kayıtları koru. Çalışan özellikleri yeniden geliştirme. Gerekçesiz yeniden yazım, yeni ürün, framework veya bağımsız uygulama yok.

Study ana ürün, Library kaynak ve kitaplık modülü, Solve bağlamsal eğitim yardımcısıdır. Öğrenci sırası Bugün · Kitaplık · Defterim · Plan · Gelişim. Yeni ana sekme ekleme. Profil sağ üstte, koç modu ayrı kalır. Library entegrasyonunu, PDF okuyucuyu, kalemi, soru çözmeyi ve mobil navigasyonu koru.

## Tasarım

Duayen renklerini, tipografisini, ikonlarını ve bileşenlerini kullan. Yeni tasarım sistemi kurma. Açık ve koyu temayı destekle. Mobil öncelikli çalış. 320, 375, 390, 430, 768 ve 1280 px genişlikleri kontrol et. Gereksiz kart, büyük başlık ve uzun açıklama ekleme. Bağlamsal işlemler az dokunuşla yapılmalı. Mümkünse en az 44 px dokunma alanı sağla. Klavye, erişilebilirlik, güvenli alanlar ve alt navigasyonu koru. Soru inceleme eylemleri kaydırmadan erişilebilir kalsın.

## Yerel veri

Çevrimdışı çalışma esas. Zorunlu üyelik, sunucu, bulut, harici yapay zekâ ve ücretli API ekleme. Öğrenci verisini dışarı gönderme. IndexedDB, kimlikler ve eski yedekler korunur. Eski verileri silme veya sessizce yeniden yorumlama. Gerekirse sürümlü, güvenli ve tekrar çalıştırılabilir göç yap. PDF ve soru görsellerini gereksiz çoğaltma. Bağımlılık eklemeden mevcut altyapının neden yetmediğini değerlendir.

## Akademik kurallar

1. Hiç açılmayan soru boş sayılmaz.
2. Atlanan soru ile açıkça boş bırakılan ayrı tutulur.
3. Yarım denemeler tamamlanmış başarı sonuçlarına katılmaz.
4. Anahtarsız cevap doğru veya yanlış sayılamaz.
5. Eminim, Kararsızım ve Tahmin ettim korunur.
6. Hata nedeni ile anlaşılma durumu bağımsızdır.
7. Anladım geçmişteki yanlış sonucunu değiştirmez.
8. PDF arşivi ve Anladım birbirinden bağımsızdır.
9. Anladım işaretlenen kayıt yeni yanlış PDF’sine girmez.
10. Çıktı onayı ilgili kayıtları Güncel’den Geçmiş’e taşır. İndirme tek başına yetmez.
11. Arşivlenen kayıt öğrenci istemedikçe yeniden gündeme gelmez.
12. İlk ve sonraki girişimler korunur.
13. Toplam cevaplama ve farklı soru sayısı ayrı hesaplanır.
14. Örnek çalışmalar kişisel istatistikleri etkilemez.
15. Arka plan süresi aktif çalışmaya eklenmez.

## Uygulama ve yayın

Küçük, sürdürülebilir değişiklikler yap. Gerçek öğrenci verisi olmadan deterministik birim ve entegrasyon testleri oluştur. İlgili Playwright regresyonlarını ve `npm run build` çalıştır. Testleri geçsin diye zayıflatma. Çevrimdışı kullanım ve yenilemeyi doğrula. Gerekiyorsa README.md ve ROADMAP.md güncelle.

Her pakette bu tabloyu ve `docs/g-series/GXX.md` teknik teslimini güncelle. Paket, tamamlanan maddeler, mevcut modüller, değişen veri alanları, testler, doğrulanmayan noktalar, sonraki paketin fonksiyonları ve veri sözleşmesi ile bilinen riskleri yaz.

Başarılı testlerden sonra tek tutarlı commit ile main’e güvenli hızlı ileri aktarım yap. Force push kullanma, uzak değişikliklerin üzerine yazma. GitHub Actions, Pages ve mümkünse canlı sürümü doğrula. Başarısız testleri, doğrulanmayan özellikleri ve fiziksel cihaz deneyimlerini başarılı gösterme. Sonucu kısa tabloda ver.

## Yol haritası

Durumlar pending, in-progress, verified, blocked. Kanıt olmadan verified kullanma.

| Paket | Konu | Durum |
|---|---|---|
| [G01](docs/g-series/G01.md) | Sistem ve veri doğruluğu | verified |
| [G02](docs/g-series/G02.md) | Soru geçmişi | verified |
| [G03](docs/g-series/G03.md) | Öğrenme takibi | verified |
| [G04](docs/g-series/G04.md) | Akıllı tekrar | verified |
| [G05](docs/g-series/G05.md) | Kişisel Deneme Talebi | verified |
| [G05-B](docs/g-series/G05-B.md) | İlk Kullanım ve Örnek Test Deneyimi | verified |
| G06 | Gelişim analizleri | pending |
| G07 | Akıllı kitaplık | pending |
| G08 | PDF güvenilirliği | pending |
| G09 | Akıllı plan | pending |
| G10 | Depolama optimizasyonu | pending |
| G11 | Öğrenci pilotu ve kalite kontrolü | pending |
| G12 | Çevrimdışı yapay zekâ pilotu | pending |
