# Duayen Study native iOS — 1.0 (2)
Kapsam: kullanıcının 13 Aralık 2026 talebiyle 120 özgün, kolay, yapay zekâ ile üretilmiş örnek soru; resmî TYT içeriği değil. Tam deneme 165 dk; Türkçe/Matematik 40 soru 50 dk; Sosyal/Fen 20 soru 25 dk. Branşlar tam denemedeki soruların aynı kalıcı kimliklerini kullanır. Bu proje mevcut web/PDF/OCR/koç platformunun yerini almaz; iOS 1.0 basit ve bağımsız sürümüdür.
- SwiftUI, iOS/iPadOS 15+, Türkçe, sıfır üçüncü taraf bağımlılığı, aynı marka ikonu.
- Mevcut web `src/swipeCode.ts` yön eşleme, eşik 48, boş ipucu 60 sn; `src/learning.ts` güven ve sonuç kategorileri Swift'e taşındı. Kalem, silgi, geri alma, soru listesi, önceki/sonraki, gece teması, büyütme/küçültme; geri bildirim yalnız sonunda. Web modülünün JS/PDF motoru yeniden yazılmadı ve değiştirilmedi.
- Gerçek zamanlı deadline, kaydet/devam et, otomatik bitiş, kalıcı doğru/yanlış/boş/net, konu dağılımı, son tamamlanmış soru kayıtları, filtre, hata nedeni, anladım/arşiv.
- Soru metni ve anahtar: Tests/questions.tsv (özgün kaynak); dağıtılan Sources/Questions.json. Harfler sabit ve karıştırılmıştır. Kullanıcıya AI doğruluk uyarısı gösterilir.
- Test: `swiftc -module-cache-path /tmp/study-cache Sources/Engine.swift Tests/main.swift -o /tmp/study-test && /tmp/study-test Sources/Questions.json`.
- Xcode: `xcodegen generate` ardından DuayenStudy.xcodeproj; bundle com.duayenalper.study, mevcut eski native kabuk imza kimliği, build 2. Eski Capacitor release dalı değiştirilmez.
- Site HTML'leri ana web projesinin public/ios-study klasöründe yayımlanır.
