/** Marka metinleri ve açık/gece teması. CSS: themes/atelier.css (açık) | night.css (gece) */
export type VisualIdentity = 'light' | 'night';

export const DEFAULT_VISUAL_IDENTITY: VisualIdentity = 'light';
export const VISUAL_STORAGE_KEY = 'duayen-visual';
export const VISUAL_ORDER: VisualIdentity[] = ['light', 'night'];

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
};

const light: BrandCopy = {
  id: 'light',
  label: 'Açık',
  product: 'Duayen Study',
  markPrimary: 'Duayen',
  markAccent: ' Study',
  tagline: 'Sade. Yerel. Net.',
  documentTitle: 'Duayen Study',
  themeColor: '#1d4ed8',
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
  programTitle: 'Plan',
  progressTitle: 'Gelişim',
  profileTitle: 'Profil',
  coachTitle: 'Programlar',
  reportsTitle: 'Raporlar',
  goalTitle: 'Bugünkü çalışman',
  dailyTitle: 'Bugünün 5 Sorusu',
};

const night: BrandCopy = {
  ...light,
  id: 'night',
  label: 'Gece',
  documentTitle: 'Duayen Study — Gece odak',
  themeColor: '#0f172a',
  todaySupport: 'Gece çalış: düşük parlaklık, aynı akış.',
};

export const BRAND: Record<VisualIdentity, BrandCopy> = {light, night};

export function normalizeVisualIdentity(raw: string | null | undefined): VisualIdentity {
  if (raw === 'night') return 'night';
  // atelier / legacy / light / unknown → açık tema
  return 'light';
}

export function readVisualIdentity(): VisualIdentity {
  try {
    return normalizeVisualIdentity(localStorage.getItem(VISUAL_STORAGE_KEY));
  } catch {
    return DEFAULT_VISUAL_IDENTITY;
  }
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
  if (id === 'night') await import('./themes/night.css');
  else await import('./themes/atelier.css');
  await import('./study.css');
}

export function applyDocumentBrand(copy: BrandCopy) {
  document.title = copy.documentTitle;
  document.documentElement.dataset.visual = copy.id;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', copy.themeColor);
  document.documentElement.style.colorScheme = copy.id === 'night' ? 'dark' : 'light';
}

export function toggleVisualIdentity(id: VisualIdentity): VisualIdentity {
  return id === 'night' ? 'light' : 'night';
}
