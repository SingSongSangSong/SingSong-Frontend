import {SongInfoReview} from '../types';
import {msg} from '../i18n';

type ReviewSummary = {
  total: number;
  label: '쉬워요' | '어려워요' | null;
  percent: number;
};

// 쉬워요(id 1)가 어려워요(id 2)보다 많을 때만 쉬워요, 아니면 어려워요
export function reviewSummary(reviews: SongInfoReview[]): ReviewSummary {
  const total = reviews.reduce((sum, r) => sum + r.count, 0);
  if (total === 0) {
    return {total: 0, label: null, percent: 0};
  }
  const count = (id: number) =>
    reviews.find(r => r.songReviewOptionId === id)?.count || 0;
  const easy = count(1);
  const hard = count(2);
  const isEasy = easy > hard;
  return {
    total,
    label: isEasy ? msg('쉬워요') : msg('어려워요'),
    percent: Math.round(((isEasy ? easy : hard) / total) * 100),
  };
}
