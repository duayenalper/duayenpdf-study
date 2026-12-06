/** Öğrenci alan/hedef seçimi → dinamik odak etiketleri */
export type StudyTrackId = 'yks' | 'lgs' | 'kpss' | 'tus' | 'uni' | 'lang' | 'general' | '';

export type StudyTrack = {
  id: Exclude<StudyTrackId, ''>;
  label: string;
  defaults: string[];
};

export const STUDY_TRACK_KEY = 'duayen-study-track';
export const STUDY_LABELS_KEY = 'duayen-study-labels';

export const STUDY_TRACKS: StudyTrack[] = [
  {id: 'yks', label: 'YKS', defaults: ['Matematik', 'Türkçe', 'Fen', 'Sosyal', 'Deneme']},
  {id: 'lgs', label: 'LGS', defaults: ['Matematik', 'Türkçe', 'Fen', 'İnkılap', 'Deneme']},
  {id: 'kpss', label: 'KPSS', defaults: ['Genel Yetenek', 'Genel Kültür', 'Eğitim', 'Deneme']},
  {id: 'tus', label: 'Tıp / TUS', defaults: ['Anatomi', 'Dahiliye', 'Soru Bankası', 'Vaka']},
  {id: 'uni', label: 'Üniversite', defaults: ['Konu Çalışması', 'Ödev', 'Proje', 'Tekrar']},
  {id: 'lang', label: 'Dil (YDS / IELTS)', defaults: ['Kelime', 'Okuma', 'Dinleme', 'Deneme']},
  {id: 'general', label: 'Diğer / Genel', defaults: ['Konu Çalışması', 'Soru Çözümü', 'Deneme', 'Tekrar']},
];

export const NEUTRAL_LABELS = ['Konu Çalışması', 'Soru Çözümü', 'Deneme', 'Tekrar'];

export function trackById(id: StudyTrackId): StudyTrack | null {
  if (!id) return null;
  return STUDY_TRACKS.find(t => t.id === id) ?? null;
}

export function readStudyTrack(): StudyTrackId {
  try {
    const v = localStorage.getItem(STUDY_TRACK_KEY);
    if (v === '' || STUDY_TRACKS.some(t => t.id === v)) return (v ?? '') as StudyTrackId;
  } catch {}
  return '';
}

export function writeStudyTrack(id: StudyTrackId) {
  try {
    localStorage.setItem(STUDY_TRACK_KEY, id);
  } catch {}
}

export function defaultLabelsFor(track: StudyTrackId): string[] {
  const t = trackById(track);
  return t ? [...t.defaults] : [...NEUTRAL_LABELS];
}

export function readStudyLabels(track: StudyTrackId = readStudyTrack()): string[] {
  try {
    const raw = localStorage.getItem(STUDY_LABELS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.every(x => typeof x === 'string') && parsed.length) {
        return parsed.map(s => s.trim()).filter(Boolean).slice(0, 24);
      }
    }
  } catch {}
  return defaultLabelsFor(track);
}

export function writeStudyLabels(labels: string[]) {
  const clean = [...new Set(labels.map(s => s.trim()).filter(Boolean))].slice(0, 24);
  try {
    localStorage.setItem(STUDY_LABELS_KEY, JSON.stringify(clean.length ? clean : NEUTRAL_LABELS));
  } catch {}
  return clean.length ? clean : [...NEUTRAL_LABELS];
}

export function applyStudyTrack(id: StudyTrackId) {
  writeStudyTrack(id);
  return writeStudyLabels(defaultLabelsFor(id));
}
