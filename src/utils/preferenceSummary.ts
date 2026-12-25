import type {VocalRange} from '../types/userInfo';
import {msg, t} from '../i18n';

const RANGE_LABEL: Record<VocalRange, string> = {
  high: msg('고음'),
  mid: msg('보통'),
  low: msg('저음'),
};

export const preferenceSummary = (p: {
  vocalRange: VocalRange | null;
  preferEasy: boolean | null;
}) =>
  [p.vocalRange && t(RANGE_LABEL[p.vocalRange]), p.preferEasy && t('쉬운 곡')]
    .filter(Boolean)
    .join(' · ') || t('설정 안 함');
