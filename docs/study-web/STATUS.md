# Study Web · durum

| Paket | ST / kapsam | Bağımlılık | Durum | Kanıt | Engel / sıradaki iş |
|---|---|---|---|---|---|
| W00 | Tüm web kapsamı, envanter | Güncel main | verified | [W00](W00.md), [test günlüğü](evidence/w00/playwright.log) | Başlangıç kanıtı tamamlandı. Kırılan Vite offline açılışı W01 önceliği. |
| W01 | Çevrimdışı/video sınırı | W00 | verified | [W01](W01.md) | Yerel kaynak kesintisi ve video sınırı doğrulandı. Sırada W02. |
| W02 | ST02 veri, ST15, ST16 | W01 | verified | [W02](W02.md) | Yerel hedef, takvim ve yedek kanıtı tamamlandı. Sırada W03. |
| W03 | ST01, ST02, ST03, ST04, ST14 | W02 | verified | [W03](W03.md), [odaklı testler](evidence/w03/focused.log), [çevrimdışı günlük](evidence/w03/offline.log) | İlk deneyim, tek öneri ve Plan geçişi doğrulandı. Sırada W04. |
| W04 | ST05, ST12, ST17 | W03 | verified | [W04](W04.md), [odaklı testler](evidence/w04/focused.log), [çevrimdışı günlük](evidence/w04/offline.log) | Kısa set ve günlük hak doğrulandı. Eski arayüz testleri W03 tabanında ayrıldı. Sırada W05. |
| W05 | ST09, ST18 | W04 | verified | [W05](W05.md), [odaklı testler](evidence/w05/focused.log), [çevrimdışı günlük](evidence/w05/offline.log) | Açık kontrol, sonuçta açılan anahtar ve ilk işaret kanıtı doğrulandı. Sırada W06. |
| W06 | ST08, ST13 | W05 | verified | [W06](W06.md), [son doğrulama](evidence/w06/confirmed.log) | G03 Web doğrulandı. ST08 motoru ve bileşeni sentetik veride doğrulandı, gerçek içerikte etkin değil. Sırada W07. |
| W07 | ST19, ST20 | W06 | verified | [W07](W07.md), [regresyon](evidence/w07/regression.log), [çevrimdışı günlük](evidence/w07/offline.log) | Kişisel hafta raporu, rekorlar ve yedek doğrulandı. Sırada W08. |
| W08 | Tüm web kapsamı | W07 | verified | [W08](W08.md), [Web kabulü](WEB-KABUL.md), [tam matris](evidence/w08/matrix.log) | Bütünleşik web kabulü tamamlandı. W00’dan kalan 24 vaka ayrı kaydedildi. Cihaz, içerik ve öğrenci gözlemi açık. W serisi burada durur. |

[Çalışma sözleşmesi](PLAN.md) · [Gelecek](FUTURE.md) · [Bağımsız G serisi](../../G-SERIES.md)
