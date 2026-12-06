import {reviewSummary} from '../src/utils/review';

const r = (easy: number, hard: number) => [
  {songReviewOptionId: 1, count: easy, selected: false, title: '쉬워요'},
  {songReviewOptionId: 2, count: hard, selected: false, title: '어려워요'},
];

describe('reviewSummary', () => {
  it('empty', () =>
    expect(reviewSummary([])).toEqual({total: 0, label: null, percent: 0}));
  it('easy wins', () =>
    expect(reviewSummary(r(3, 1))).toEqual({
      total: 4,
      label: '쉬워요',
      percent: 75,
    }));
  it('tie goes hard', () =>
    expect(reviewSummary(r(1, 1))).toEqual({
      total: 2,
      label: '어려워요',
      percent: 50,
    }));
  it('all hard', () =>
    expect(reviewSummary(r(0, 2))).toEqual({
      total: 2,
      label: '어려워요',
      percent: 100,
    }));
});
