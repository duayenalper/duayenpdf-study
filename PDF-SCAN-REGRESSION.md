# PDF tarayıcı regresyon incelemesi — 2026-12-10

## Gerçek dosyalar ve tarihçe

Kullanıcının iki telifli dosyası yalnızca çalışma ortamında kullanıldı; depoya eklenmedi. 18 sayfalık 120 soruluk KPSS ve 74 sayfalık 225 soruluk konu tarama kitabının eski sürümlerinde PDF.js metin çıkarımı ve ilgili sürümün sayfa/soru/anahtar kuralları ayrı ayrı koşturuldu (bu tablo eski sürümlerin tarayıcı arayüzü kabulü değil, çekirdek tanısıdır).

| Commit | KPSS bulunan / eşlenen | 225'lik kitap bulunan / eşlenen |
| --- | ---: | ---: |
| 78996ca | 144 / 0 | 345 / 0 |
| 8ce77d1 | 120 / 0 | 82 / 0 |
| 0ca2dde | 120 / 120 | 82 / 0 |
| 7f90e52 | 120 / 120 | 82 / 0 |
| 3771499 | 120 / 0 | 56 / 0 |
| f7392a3 | 140 / 0 | 60 / 0 |
| Bu düzeltme (gerçek Chromium çevrimdışı kabulü) | **120 / 120** | **225 / 225** |

## Kök nedenler

- KPSS Genel Kültür başlığında şablondan kalmış Genel Yetenek kodu var; açık konu başlığı koddan daha güvenilir. Diğer yandan 3771499, sıraya göre eşlemeyi tamamen kaldırıp etiketi zorunlu yaptı. Eksik veya hatalı başlıklar bütün blokları anahtarsız bırakıyordu.
- İkinci dosyada PDF.js bazı basılı rakamları C0 kontrol kodları olarak çıkarıyor; örneğin `U+0014 U+0011` görsel olarak `1.`. Sadece bu doğrulanabilir dar sayı kalıbı düzeltilir; bütün PDF metni sezgisel olarak dönüştürülmez.
- Bazı seçenekler PDF metninde `A)` yerine `A` veya `C seçenek...` olarak çıkar; grafiğin içindeki münferit harfler ise seçenek değildir.
- 3771499'da soru grubu dizisinin sayfa numarası ile indekslenmesi, kapsamı ve eksik soru kurtarmayı bozuyordu. Aynı değişiklikte sağ sütun kırpma ile sol sütun kapsamı karışabiliyordu.
- f7392a3'te sayfada herhangi bir vektör/görsel veya soru işareti olması, şıksız numaralı metinleri soru kabul etmeye izin veriyordu. Bir sayfadaki grafik başka bir numaralı paragrafı soru haline getirmez.
- 225'lik kitabın 11 anahtar serisi tekrar 1'den başlıyor. Başlık rakamları metin katmanında yokken seriler basılı soru numaralarının kümeleri ve belge sırası ile bağlanmalıdır; tüm cevapları tek diziye çevirip soru indeksine göre atamak yasaktır.

## Yeni kurallar

1. Sayfayı normalleştirilmiş metin konumu ile sütunlara ayır, sayı çapasını çöz.
2. A–D veya A–E eksiksiz sıralı seçenek dizisi bulmadan otomatik soru oluşturma. Ara harfler ve iç maddeler tek başına kanıt değildir.
3. Soru üstünde pay ve son seçenek bağlı satırları için alt pay bırak; sonraki sayı çapasını aşma. Soru numarasını yalnız diğer pikselleri kesmeyeceği doğrulanırsa görselden çıkar. Görseli piksel bazında boş kenarlarından kırp.
4. Cevapları test kimliği ve basılı numara ile ata. Etiketsiz, yeniden başlayan seri sayısı ve numara kümeleri uyumlu olduğunda belge sırasını kullan; en fazla bir eksik blokta diğer tam blokların kanıtı ile eksik numarayı raporla. Çelişki varsa otomatik cevap yok.
5. Eksik cevap puanlanmaz. Yerel PDF.js ve önceden kurulmuş Tesseract varlıkları kullanılır; herhangi bir sunucuya PDF gönderilmez.

## Kaynaklar

- [PDF.js display API / TextItem](https://github.com/mozilla/pdf.js/blob/master/src/display/api.js): text transform, width, height ve worker tabanlı sayfa çıkarımı.
- [Tesseract.js API](https://github.com/naptha/tesseract.js/blob/master/docs/api.md): sayfa segmentasyonu, bloklar ve worker tanıma.
- [Tesseract.js performans rehberi](https://github.com/naptha/tesseract.js/blob/master/docs/performance.md): worker yeniden kullanımı, bellek sınırları ve kontrollü paralellik.

## Tekrar çalışma

```sh
npm ci
npm run build
node scripts/key-unit.mjs
node scripts/pdf-detection-unit.mjs
npm run preview
# başka terminalde; dosyalar depoda değildir:
EXPECTED_CHOICES=5 node scripts/real-pdf-regression.mjs /path/to/booklet.pdf 120 17
EXPECTED_CHOICES=5 node scripts/real-pdf-regression.mjs /path/to/second.pdf 225 72 73
```

Kabul koşucusu Poppler ile anahtar sayfalarını bağımsız okur, Chromium'da ağ kapalı iken gerçek uygulamada soru sayısı, basılı numara, her cevap harfi, seçenek sayısı ve görüntü sayısını doğrular. Fiziksel telefon performansı ve tüm kırpımların piksel düzeyinde görsel denetimi ayrı kabul koşullarıdır.
