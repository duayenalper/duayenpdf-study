# Study Web · web kabulü

Bu belge yerel üretim derlemesini, gerçek içerik ve cihaz kabulünü ayrı izler. [Paket sözleşmesi](PLAN.md) · [W00 temel ölçümleri](W00.md) · [Paket durumu](STATUS.md).

## Doğrulanan web ölçütleri

Test kimlikleri, Playwright dosyası ve test başlığının ayırt edici bölümüyle verilir. A ve B bütünleşik kabul senaryolarıdır.

| ST | Bileşen / işlev | Veri kaynağı | Test kimliği ve kanıt | Sınır |
|---|---|---|---|---|
| ST01 · Karşılama | `Study.Today`, `selectToday` | Yerel çalışma ve Kitaplık durumu | `today-recommendation` · “temiz ekranda örnek ve PDF yolu”; A | Temiz profil kitap eklemeyi teklif eder. İsim formu ve zorunlu sihirbaz yok. |
| ST02 · Hedef ve motivasyon | `WeeklyGoalControl`, `setWeeklyGoal`, `validStudyIntent` | Yerel profil ve etkin hafta kayıtları | `study-calendar` · “hafta sınırı”; `today-recommendation` · “tek niyet v4 yedekte”; B | Tercihler isteğe bağlıdır. Koç programı ve günlük soru hedefi ayrı kalır. |
| ST03 · Örnek beş | `SampleResult`, G05-B `beginExample` | Bellekteki beş yerel örnek ve çözüm | `g05b` · “çevrimdışı çözüm” ve “kalıcı veri izolasyonu”; A | Yenileme örneği sonlandırır, kişisel rapor boş kalır. |
| ST04 · Bugün | `selectToday`, `Study.Today` | Gerçek yarım oturum, uygun plan, vade, kitap | `today-recommendation` · “Bugün seçicisi”; A/B | Yarım iş öncelikli, Kitaplık serbest. |
| ST05 · Günün Beşi | `dailyReviewOptions`, `dueReviews`, `dailySession` | Bitmiş kişisel girişim, vade ve etkin kimlikler | `g04` · “iki tema, altı genişlik”; `daily-return` · “G04 sıralaması”; A | En çok beş, uygun kayıt yoksa seçki yok. |
| ST08 · Üç aşama | `TopicEvidence`, `assessTopic` | Doğrulanmış konu, soru ailesi, aşama ve ilk işaret sözleşmesi | `topic-evidence` · “tam eşikler”, “aynı aile” ve “konu bileşeni” | Motor ve bileşen sentetik veride sınanır. Gerçek içerikte etkin değildir. |
| ST09 · Anlık geri bildirim | `feedbackMode`, `main.checkAnswer` | Açık kontrol, doğrulanmış anahtar ve ilk işaret | `session-feedback` · “çevrimdışı serbest pratikte açık kontrol” ve “süreli ve sonuçlar kapalı”; A/B | Serbest pratikte açık istekle. Deneme ve varsayılan günlük tekrarda sonuç sona kalır. |
| ST12 · Kişisel tekrar | `Study.Reviews`, `eligibleReviews`, `buildReviewSchedule` | Bitmiş geçmiş, vade, arşiv/gizlilik ve anahtar | `daily-return` · “anahtar ve arşiv”; `g02` · soru geçmişi; A/B | Arşivli, gizli, atlanan ve güvenilir anahtarı olmayan soru otomatik seçilmez. |
| ST13 · Kalıcılık | `Growth.CheckSummary`, `verification` | Tarihli Anladım beyanı ve aynı sorudaki sonraki bitmiş girişim | `g03` · “beyan, ilk yanıt, tarih”; `topic-evidence` · “ertesi gün G03”; `weekly-report` · “G03 haftasında” | Soru düzeyinde kanıttır. Konu hâkimiyeti çıkarılmaz. |
| ST14 · Görevler | `ProgramPanel`, `taskProgress`, `selectToday` | İçe alınmış koç programı ve yerel tamamlama | `today-recommendation` · “offline görev ve tekrar aynı gün”; `videos` · “dış istek göndermez”; B | Atanmış video görünür. Katı modda oynatma kapalı, diğer görevler açık. |
| ST15 · Haftalık istikrar | `studyCalendar`, `weeklyStreak` | Kayıtlı yerel bitiş günü ve etkin haftalık hedef | `study-calendar` · “yerel hafta, bitiş günü”; B | Hedefsiz aralıkta dizi kurulmaz. Açık hafta erken tamamlanırsa bir kez sayılır. |
| ST16 · Takvim | `StudyCalendar`, `weekDays` | Bitmiş girişimlerin yerel günleri | `study-calendar` · “hafta sınırı, ay detayı”; B | Bitiş günü kayıpsa tarih atanmaz. Odak süresi ayrı ölçüdür. |
| ST17 · Geri dönüş | `dailyReviewOptions`, `dailyReviewStorage` | Son soru çalışma günü ve uygun vadeler | `daily-return` · “kısa dönüş sabit kalır” ve “yarım deneme”; B | Üç yerel gün, en çok üç gerçek soru. Kısa set günlük hakkı kullanır. |
| ST18 · Oturum sonu | `Study.ResultSheet`, `sessionSummary` | Biten girişim, ilk işaret, gerçek yanıt sayısı ve önceki yanlış | `session-feedback` · “geri bildirim kipi ve sonuç kanıtı”; A | Örnek sonucu bellektedir. Sonucu yeniden açmak yeni girişim oluşturmaz. |
| ST19 · Kişisel rekor | `WeeklyReport`, `weeklyReport` | Etkin hedef ve tekil soru çalışma günleri | `weekly-report` · “rekorlar dönem sonuna kadar”; B | İki türetilmiş rekor. Ödül veya eşitlik kutlaması yok. |
| ST20 · Haftalık rapor | `WeeklyReport`, `weeklyReport` | Bitmiş kişisel girişimler, kayıtlı yerel hafta, anahtarlı yanıt ve G03 kontrolü | `weekly-report` · “3/5 %60” ve “örnek yalıtımı”; A/B | Yanıt doğruluğu doğru / anahtarlı işaret. Net ve zorluk eşdeğerliği çıkarılmaz. |

[İlk deneyim](W03.md) · [Tekrar ve dönüş](W04.md) · [Geri bildirim](W05.md) · [Kalıcılık](W06.md) · [Rapor ve rekor](W07.md).

Her senaryo mobil ve masaüstü Chromium'da geçti. A'da kişisel PDF ve üç soruluk tekrar iki bitmiş girişim olarak yedeğe girdi. Rapor beş işaretli yanıt, üç farklı soru, bir açık boş, bir şüpheli doğru ve 4/5 doğruluk gösterdi. Yedek temiz profile aynı veriyle döndü. B'de eski yedeğin tekrar içe alınmasından önce ve sonra üç girişim, bir arşiv ve tek koç ödevi tamamlaması aynıydı. Pazar raporunda 2/3 gün, pazartesi açılan yeni haftada 0/5 gün görüldü. Dört koşuda dış HTTP(S) isteği sıfırdı. [Senaryo ve veri günlüğü](evidence/w08/acceptance.log) · [Koyu tema](evidence/w08/b-night-390.png).

## İçerik bekleyen

ST08 motoru ve bileşeni sentetik doğrulanmış soru aileleriyle çalışır. Kişisel PDF etiketleri doğrulanmış konu, bağımsız aile veya aşama kanıtı sağlamaz. Üretim web ekranı doğrulanabilir G03 soru kontrolünü ve konu kanıtı eksikliğini gösterir. ST06 konu yolu, ST07 mikro ders, ST10 yanlış açıklaması ve ST11 ipuçları içerik pilotunun tasarım sözleşmesindedir. [Gelecek tasarımları](FUTURE.md).

## Cihaz bekleyen

Linux Chromium ve WebKit kod, tarayıcı ve kaynak kesintisi kanıtı verir. Fiziksel iPhone Safari, ana ekran PWA ve native depoları ayrı koşul ve veri uyumu gerektirir. Fiziksel uçak modu, iOS yükseltme, cihazlar arası paylaşım/AirDrop ve ekran okuyucu gerçek cihazda ölçülmedi. iOS/App Store aşaması için ayrıca talimat gerekir. [Cihaz kabulü](../../DEVICE-ACCEPTANCE.md).

## Gerçek öğrenci gözlemi

Bu oturum yapılmadı. Beş gönüllü öğrenciye aynı görev kartı sırayla verilir. Her öğrenci ayrı temiz tarayıcı profili ve kimliksiz sentetik PDF kullanır. Tekrar ve eski yanlış görevlerinde hazır sentetik geçmiş sağlanır. Gözlemci ilk denemede açıklama vermez. Öğrenci yardım istediğinde istek kaydedilir ve görevi sonraki adıma taşıyacak en kısa açıklamayı alır. Katılım gönüllüdür ve öğrenci istediğinde durabilir.

1. “Bir örnek çalışmayı başlat.”
2. “Örnekten çıkıp kendi kitabına dön.”
3. “Bugün önerilen tekrarın neden karşına çıktığını kendi sözlerinle anlat.”
4. “Defterim veya Gelişim’de eski bir yanlışının şu anki durumunu bul.”
5. “Haftalık soru çalışma hedefini değiştir ve değişikliğin ne zaman geçerli olduğunu söyle.”

Yerel kayıt alanları görev numarası, tamamlama, süre (saniye), yanlış dokunuş ve ilk yardım isteği. Önceden belirlenen başlangıç, görev kartının okunması bittiği andır. Bitiş, doğru ekranın veya açıklamanın doğrulandığı andır. Yanlış dokunuş, görevi ilerletmeyen ve geri dönüş gerektiren eylemdir. Beş öğrenci için görev başına tamamlayan sayısı, medyan süre, yanlış dokunuş toplamı ve yardım isteyen sayısı tutulur. Öğrenci adı, hesap bilgisi, kitap içeriği, ses veya ekran kaydı alınmaz. Kayıt yerel kalır.
