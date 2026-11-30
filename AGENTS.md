# Codex çalışma rehberi
- Önce README.md, ROADMAP.md ve bu dosyayı oku; güncel main üzerinden çalış, bağımsız proje veya fork oluşturma.
- ROADMAP.md'deki ilk hazır, tamamlanmamış paketi seç. Bağımlı özellikleri aynı pakette tamamla; daha sonraki kapsamı ekleme.
- Yerel/offline yaklaşımı, öğrenci verilerini ve kararlı kimlikleri koru. Mevcut PDF/OCR/optik motorunu tekrar yazma. Var olan modülleri yeniden kullan.
- İçe aktarmada şema ve referansları doğrula; geçersiz dosya mevcut veriyi değiştirmesin. Tekrar aktarım idempotent olsun. Eski yedekleri destekle.
- Mobil uyumluluk, Türkçe metin, erişilebilir etiketler ve mevcut tasarım dilini koru. Sunucu/üyelik gerektirme.
- Yeni iş için odaklı test, mevcut regresyonları ve npm run build çalıştır. Çalışmayan ortamda erişilebilen testleri yap, doğrulanamayanları bildir.
- README'deki kısa modül haritasını ve ROADMAP durumunu güncelle. Değişiklikleri tek tutarlı commit ile main'e aktar; GitHub Actions / Pages sonucunu mümkünse kontrol et. Güvenli fast-forward kullan, geçmişi yeniden yazma.
- Tamamlanma: kod, veri uyumluluğu, testler, rehber ve yayın durumu ayrı ayrı raporlanır. Doğrulanmayanı kesinleşmiş gibi yazma.

- Tüm yol haritası paketleri tamamlandıysa yeni özellik uydurma; mevcut durum ve doğrulanan yayın bilgilerini raporla, kullanıcının tanımladığı yeni kapsamı bekle.
