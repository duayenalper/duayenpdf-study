# UI Unify — proje hafızası

Bu dosya **tek tema + kompakt hero + alan seçimi + kritik UI** paketinin tek kaynaklı adım kuyruğudur.

Kullanıcı **「devam」** veya **「sıradaki adıma geç」** dediğinde ajan yalnızca `current` adımını uygular; sonraki adımlara sıçramaz.
Tamamlanan adımlar `done` olur; `current` bir sonraki `todo` satırına kayar.

Kaynak brief: kullanıcı mesajı (birleşik açık/gece tema, header toggle, kompakt odak, dinamik alan, canlı UI hataları).

## Durum

| Alan | Değer |
|---|---|
| `current` | **—** (kuyruk bitti) |
| `status` | `done` — 01–06 tamam |
| Son güncelleme | 2026-12-06 ~22:25 Europe/Istanbul |

## Komutlar (kullanıcı → ajan)

| Kullanıcı der | Ajan yapar |
|---|---|
| devam / sıradaki adıma geç | Yalnızca `current` adımı → odaklı test/build → bu dosyayı güncelle → commit/push |
| adım N yap | Belirtilen numarayı yap |
| durumu özetle | Bu tabloları + CI/yayın durumunu kısaca raporla |

## Adım kuyruğu

| # | Başlık | Durum | Not |
|---|---|---|---|
| 01 | Tek tema light/night; Profil Görsel kimlik kaldır; header toggle; gece token (#0F172A/#1E293B/#F8FAFC/#94A3B8) | `done` | brand.ts light\|night; ThemePager yok |
| 02 | Kompakt hero odak kapsülü + yüzen mini sayaç (Duraklat / ✓ Bitir) | `done` | FocusHero is-compact; FloatingFocusPill |
| 03 | Dinamik alan/hedef (rol pop-up + Profil etiket CRUD) | `done` | studyTrack.ts; RoleOnboarding track step |
| 04 | Kritik UI: opak modal, soğuk açılış Bugün, Gelişim→Öğrenme, FileDrop TR, Bugün 2+1 kart, sihirbaz gün nowrap | `done` | WorkspaceNav cold today; FileDrop |
| 05 | Video tarihi GG.AA.YYYY + gece Gelişim alt sekme M3 segmented parity | `done` | TrDateInput; night segmented |
| 06 | Doğrulama: odaklı Playwright + `npm run build` + main FF | `done` | build ✓; mobil 13/13 (+1 skip); main FF |

## Kurallar

- Her turda yalnız bir adım.
- Veri şeması/OCR motoruna dokunma; localStorage anahtarları geriye uyumlu map edilsin (`atelier`/`legacy` → `light`).
- Mobil + web aynı CSS token’larıyla.
- Test kırılırsa aynı adımda düzelt; “sonraya bırak” yok.
- Adım bitince: bu dosya + gerekirse README kısa not + tek commit + mümkünse main FF.
- Tüm adımlar `done` ise yeni özellik uydurma; durum raporla, yeni kapsam bekle.

## Tur günlüğü

- 2026-12-06: 01–04 kodda uygulandı; kuyruk hafızası açıldı.
- 2026-12-06: Adım 05 — TrDateInput + gece Gelişim segmented; rol modal Atla helper düzeltmesi; odaklı 9/9 mobil test yeşil.
- 2026-12-06: Adım 06 — `focus-float` Serbest→Kronometre; build ✓; mobil suite 13 geçti; main FF.
