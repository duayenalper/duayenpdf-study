# Material 3 Expressive — proje hafızası

Bu dosya Duayen PDF görsel/akış iyileştirmelerinin **tek kaynaklı** adım kuyruğudur.
Kullanıcı **「sıradaki adıma geç」** dediğinde ajan yalnızca `current` adımını uygular; sonraki adımlara sıçramaz.
Tamamlanan adımlar `done` olur; `current` bir sonraki `todo` satırına kayar.

Kaynak brief: kullanıcı mesajı (M3E tipografi, rol pop-up, nav rail, Pomodoro, Bugün/Çöz/Program/Gelişim/Koç/Profil).

## Durum

| Alan | Değer |
|---|---|
| `current` | **—** |
| `status` | `done` — M3E kuyruğu tamam |
| Son güncelleme | 2026-12-06 ~22:45 Europe/Istanbul |

## Komutlar (kullanıcı → ajan)

| Kullanıcı der | Ajan yapar |
|---|---|
| sıradaki adıma geç | Yalnızca `current` adımı uygula → test/build → bu dosyayı güncelle → commit/PR |
| adım N yap | Belirtilen numarayı yap (sırayı bozma; gerekirse not düş) |
| durumu özetle | Bu tabloları ve canlı/CI durumunu kısaca raporla |

## Adım kuyruğu

| # | Başlık | Durum | Not |
|---|---|---|---|
| 01 | Tipografi: Plus Jakarta Sans + tabular/JetBrains Mono + vurgulu ölçek | `done` | Self-host fontsource; çevrimdışı SW cache |
| 02 | Doğrudan Bugün açılış + cam rol pop-up + header rol pill | `done` | Tam ekran kapı kaldırıldı |
| 03 | Masaüstü Navigation Rail (≥768px); mobilde alt bar | `done` | 80px sol rail; aktif kapsül |
| 04 | Top App Bar: çevrimdışı rozet, ayarlar ikonu sadeleştirme | `done` | Rozet + ikon-only ayarlar |
| 05 | M3E light renk/tonal yüzeyler (kobalt primary, surface container) | `done` | #1D4ED8 / #F8FAFC / 20px kart |
| 06 | Hero: Pomodoro + serbest kronometre + etiket + kaydet | `done` | Odak kartı; IDB `focusSessions` |
| 07 | Yüzen mini sayaç + sekme başlığı süresi | `done` | Çöz’de float + `(mm:ss) Duayen pdf` |
| 08 | Bugün: drag-drop kartlar, hedef çipleri, KPI | `done` | Dropzone + 20/40/60/100 + KPI |
| 09 | Çöz: aktif çalışma masası (üst çubuk, yarıda kalanlar, arşiv) | `done` | Startbar + ilerleme + arşiv filtre |
| 10 | Program: haftalık görünüm + kendi plan şablonu | `done` | Pzt–Paz şerit + öğrenci şablon |
| 11 | Gelişim > Öğrenme filtre gruplama | `done` | Sonuç satırı + akıllı chip’ler |
| 12 | Konu analizi ısı haritası + tekrar başlat | `done` | Isı çubuğu + Tekrar Başlat |
| 13 | Koçuma sor / Videolar kart iyileştirmeleri | `done` | Bilgi rozeti + özet; video önizleme |
| 14 | Koç Programlar: 3 adımlı sihirbaz | `done` | Stepper + hatırlanan koç adı |
| 15 | Raporlar: otomatik özet analiz ekranı | `done` | Özet kart + dropzone |
| 16 | Karanlık mod (gece odak) | `done` | night.css #0B1120 / #1E293B |
| 17 | Profil: tema isimleri, OCR fayda kartı, yedek hatırlatıcı | `done` | Açık/Koyu/Klasik Mor + OCR + yedek |

## Kurallar

- Veri şeması / IndexedDB / PDF-OCR motoru değişmez (AGENTS.md).
- Her adım sonunda: odaklı test + `npm run build`; README kısa not; ROADMAP’e M3E satırı.
- Atelier/Klasik geri alınabilirliği, M3E light oturana kadar korunur; tema yeniden adlandırması adım 17.
- Fiziksel cihaz kabulü Paket 14’ten bağımsız; M3E adımları onu bloke etmez.

## Günlük

### 2026-12-06
- Proje hafızası oluşturuldu.
- Adım 01–02 uygulandı: fontlar, doğrudan Bugün, rol dialog + header pill.
- Adım 03 uygulandı: ≥768px sol Navigation Rail; mobilde alt bar + aktif kapsül.
- Adım 04 uygulandı: çevrimdışı rozet (“Cihazında güvende”) + ikon-only Ayarlar.
- Adım 05 uygulandı: kobalt primary, tonal surface kartlar, teal secondary.
- Adım 06 uygulandı: Hero Pomodoro/serbest kronometre, etiket, Bitir ve kaydet → Bugünkü çalışman.
- Adım 07 uygulandı: yüzen mini sayaç + sekme başlığı; sayaç sekme değişince durmaz.
- Adım 08 uygulandı: PDF/ZIP sürükle-bırak, hedef çipleri, KPI, tekrar ? bilgisi.
- Adım 09 uygulandı: Çöz çalışma masası (üst çubuk, yarıda kalanlar, arşiv filtre).
- Adım 10 uygulandı: Program Pzt–Paz şeridi, dropzone, kendi haftalık plan şablonu.
- Adım 11 uygulandı: Öğrenme filtreleri sonuç / akıllı iki satıra ayrıldı.
- Adım 12 uygulandı: Konu analizi ısı haritası + Bu Konudan Tekrar Başlat.
- Adım 13 uygulandı: Koçuma sor bilgi rozeti/özet; video önizleme + kart içi tarih.
- Adım 14 uygulandı: Koç program 3 adımlı sihirbaz + hatırlanan koç adı.
- Adım 15 uygulandı: Koç rapor özet analizi (Pomodoro, soru, konu, emoji).
- Adım 16 uygulandı: Gece Odak karanlık tema (#0B1120 / #1E293B).
- Adım 17 uygulandı: Tema fayda isimleri, OCR kurulum kartı, tek tıkla yedek hatırlatıcı.
- M3E 01–17 kuyruğu tamamlandı.
- Post-audit: Gece Odak nav/odak kontrastı ve bozulmuş night.css renk token’ları düzeltildi.
