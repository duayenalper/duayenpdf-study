# Görsel kimlik (Atelier)

Duayenpdf’in Apple tarzı görsel kimliği. Kalıplar [emilkowalski/skills · apple-design](https://github.com/emilkowalski/skills/tree/main/skills/apple-design) rehberinden uyarlandı: anında basış geri bildirimi, yarı saydam malzeme, boyut bazlı tipografi, azaltılmış hareket.

## Kimlik
| | Atelier (varsayılan) | Klasik (legacy) |
|---|---|---|
| Slogan | Sade. Yerel. Net. | Öğrenmenin yeni nesli |
| Hero | Bugün netleş. | Her soru, bir adım ileri. |
| Vurgu | `#0071e3` | `#5842d7` |
| Zemin | `#f5f5f7` | `#f6f5fa` |
| Yazı | Sistem / SF Pro | Inter / system |
| Dosya | `src/themes/atelier.css` | `src/themes/legacy.css` |

Marka metinleri: `src/brand.ts` (her iki kimlik).

## Geri alma
1. **Uygulamadan:** Profil → Görsel kimlik → Klasik, veya **alt menüde sağa/sola kaydır** (sayfa yenilenir; IndexedDB etkilenmez).
2. **Koddan:** `DEFAULT_VISUAL_IDENTITY` değerini `src/brand.ts` içinde `'legacy'` yap.
3. **Tam geri dönüş:** `git revert` veya bu dalı birleştirmeden kapat.

`localStorage` anahtarı: `duayen-visual` (`atelier` | `legacy`).

## Rol seçimi
İlk açılışta tam ekran **Öğrenci / Eğitim koçu** sorulur. Ana sayfalarda rol anahtarı yoktur; değişim yalnız **Profil → Kullanım biçimi** içindedir. Mevcut kaydı olan cihazlar otomatik geçiş yapar (`duayen-role-onboarded`).

## Kapsam
Üst marka, Bugün kahramanı, PDF/ZIP kartları, çalışma alanı sekmeleri, deneme/optik, geçiş sayfaları, program/rapor/öğrenme/video panelleri, ikon, manifest ve `theme-color`. Veri şeması, OCR/PDF motoru ve yol haritası paketleri değişmedi.
