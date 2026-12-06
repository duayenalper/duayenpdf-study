/** Görsel kimlik ve marka metinleri. Tema dosyaları: themes/atelier.css | themes/legacy.css */
export type VisualIdentity = 'atelier' | 'legacy';

/** Varsayılan kimlik. 'legacy' yaparak mor arayüze dön (veya Profil → Görsel kimlik). */
export const DEFAULT_VISUAL_IDENTITY: VisualIdentity = 'atelier';

export const VISUAL_STORAGE_KEY = 'duayen-visual';

export type BrandCopy = {
  id: VisualIdentity;
  label: string;
  product: string;
  markPrimary: string;
  markAccent: string;
  tagline: string;
  documentTitle: string;
  themeColor: string;
  todayEyebrow: (day: string) => string;
  todayHeadline: string;
  todayEmphasis: string;
  todaySupport: string;
  focusEyebrow: string;
  focusTitle: string;
  emptyOngoingTitle: string;
  emptyOngoingBody: string;
  growthEyebrow: string;
  growthTitle: string;
  growthSupport: string;
  historyEyebrow: string;
  historyTitle: string;
  progressEyebrow: string;
  pdfTitle: string;
  pdfBody: string;
  pdfCta: string;
  zipTitle: string;
  zipBody: string;
  zipCta: string;
  prepareTitle: string;
  prepareSupport: string;
  autoDetectEyebrow: string;
  solveTitle: string;
  programTitle: string;
  progressTitle: string;
  profileTitle: string;
  coachTitle: string;
  reportsTitle: string;
  goalTitle: string;
  dailyTitle: string;
  visualSectionTitle: string;
  visualSectionBody: string;
  visualAtelierHint: string;
  visualLegacyHint: string;
};

const atelier: BrandCopy = {
  id: 'atelier',
  label: 'Atelier',
  product: 'Duayenpdf',
  markPrimary: 'Duayen',
  markAccent: 'pdf',
  tagline: 'Sade. Yerel. Net.',
  documentTitle: 'Duayenpdf — Bugün netleş',
  themeColor: '#0071e3',
  todayEyebrow: day => `Bugün · ${day}`,
  todayHeadline: 'Bugün ',
  todayEmphasis: 'netleş.',
  todaySupport: 'Planını aç, sorunu çöz, cihazında kalsın.',
  focusEyebrow: 'Devam',
  focusTitle: 'Yarıda kalanlar',
  emptyOngoingTitle: 'Hazırsın',
  emptyOngoingBody: 'Açık deneme yok. Bir PDF veya paketle başla.',
  growthEyebrow: 'Gelişim',
  growthTitle: 'Öğrenme geçmişim',
  growthSupport: 'Zayıf noktaları yeniden çöz; netleşenleri arşivle.',
  historyEyebrow: 'Arşiv',
  historyTitle: 'Deneme geçmişi',
  progressEyebrow: 'Özet',
  pdfTitle: 'PDF’den deneme',
  pdfBody: 'Yükle; sorular kendiliğinden ayrılsın.',
  pdfCta: 'PDF seç',
  zipTitle: 'Hazır banka',
  zipBody: 'Öğretmen paketini hemen aç.',
  zipCta: 'Paket seç',
  prepareTitle: 'Denemeni hazırla',
  prepareSupport: 'Sorular otomatik ayrılır. Çizmen gerekmez.',
  autoDetectEyebrow: 'Otomatik tespit',
  solveTitle: 'Çöz',
  programTitle: 'Program',
  progressTitle: 'Gelişim',
  profileTitle: 'Profil',
  coachTitle: 'Programlar',
  reportsTitle: 'Raporlar',
  goalTitle: 'Bugünkü çalışman',
  dailyTitle: 'Bugünün 5 Sorusu',
  visualSectionTitle: 'Görsel kimlik',
  visualSectionBody: 'Atelier (Apple tarzı) veya önceki mor arayüz. Değişim anında uygulanır; veriler etkilenmez.',
  visualAtelierHint: 'Açık zemin, sistem tipografi, cam yüzeyler',
  visualLegacyHint: 'Önceki mor Duayenpdf görünümü',
};

const legacy: BrandCopy = {
  id: 'legacy',
  label: 'Klasik',
  product: 'Duayenpdf',
  markPrimary: 'Duayen',
  markAccent: 'pdf',
  tagline: 'Öğrenmenin yeni nesli',
  documentTitle: 'Duayenpdf — Her soru, bir adım ileri',
  themeColor: '#5842d7',
  todayEyebrow: day => `BUGÜN · ${day}`,
  todayHeadline: 'Her soru, bir ',
  todayEmphasis: 'adım ileri.',
  todaySupport: 'Çalışmanı planla, sorularını çöz.',
  focusEyebrow: 'ODAKLAN',
  focusTitle: 'Devam eden denemeler',
  emptyOngoingTitle: 'Yeni bir başlangıç',
  emptyOngoingBody: 'Henüz devam eden deneme yok. İlk PDF’ni yükleyerek başla.',
  growthEyebrow: 'GELİŞİMİN',
  growthTitle: 'Öğrenme geçmişim',
  growthSupport: 'Yanlış, boş ve kararsız soruları yeniden çöz; anladıklarını arşivle.',
  historyEyebrow: 'KAYITLARIN',
  historyTitle: 'Deneme geçmişi',
  progressEyebrow: 'İLERLEMEN',
  pdfTitle: 'PDF’den deneme oluştur',
  pdfBody: 'PDF yükle, sorular otomatik ayrılsın.',
  pdfCta: 'PDF seç',
  zipTitle: 'Hazır soru bankası aç',
  zipBody: 'Öğretmen paketini doğrudan çöz.',
  zipCta: 'Paket seç',
  prepareTitle: 'Denemeni hazırla',
  prepareSupport: 'Sorular otomatik ayrılır. Çizmen gerekmez.',
  autoDetectEyebrow: 'OTOMATİK SORU TESPİTİ',
  solveTitle: 'Soru çöz',
  programTitle: 'Program',
  progressTitle: 'Gelişim',
  profileTitle: 'Profil ve ayarlar',
  coachTitle: 'Koç çalışma alanı',
  reportsTitle: 'Raporlar',
  goalTitle: 'Bugünkü çalışman',
  dailyTitle: 'Bugünün 5 Sorusu',
  visualSectionTitle: 'Görsel kimlik',
  visualSectionBody: 'Atelier (Apple tarzı) veya önceki mor arayüz. Değişim anında uygulanır; veriler etkilenmez.',
  visualAtelierHint: 'Açık zemin, sistem tipografi, cam yüzeyler',
  visualLegacyHint: 'Önceki mor Duayenpdf görünümü',
};

export const BRAND: Record<VisualIdentity, BrandCopy> = {atelier, legacy};

export function readVisualIdentity(): VisualIdentity {
  try {
    const saved = localStorage.getItem(VISUAL_STORAGE_KEY);
    if (saved === 'atelier' || saved === 'legacy') return saved;
  } catch {}
  return DEFAULT_VISUAL_IDENTITY;
}

export function writeVisualIdentity(id: VisualIdentity) {
  try {
    localStorage.setItem(VISUAL_STORAGE_KEY, id);
  } catch {}
}

export function brandFor(id: VisualIdentity = readVisualIdentity()): BrandCopy {
  return BRAND[id];
}

export async function loadVisualStyles(id: VisualIdentity): Promise<void> {
  if (id === 'legacy') await import('./themes/legacy.css');
  else await import('./themes/atelier.css');
}

export function applyDocumentBrand(copy: BrandCopy) {
  document.title = copy.documentTitle;
  document.documentElement.dataset.visual = copy.id;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', copy.themeColor);
}
