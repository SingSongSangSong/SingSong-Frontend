import type {VocalRange} from '../types/userInfo';

const RANGE_LABEL: Record<VocalRange, string> = {
  high: '고음',
  mid: '보통',
  low: '저음',
};

export const preferenceSummary = (p: {
  vocalRange: VocalRange | null;
  preferEasy: boolean | null;
}) =>
  [p.vocalRange && RANGE_LABEL[p.vocalRange], p.preferEasy && '쉬운 곡']
    .filter(Boolean)
    .join(' · ') || '설정 안 함';
