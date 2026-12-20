import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {HotTrendingModule} from '../src/components/module/HotTrendingModule';
import useChartV2Store from '../src/store/useChartV2Store';

jest.mock('../src/api/song-api', () => {
  const song = (songId: number) => ({songId, songName: `곡${songId}`});
  return {
    getV2Chart: jest.fn(async () => ({
      data: {
        time: '2026-12-20T00:00:00',
        gender: 'MALE',
        ageGroup: '20',
        userKey: 'k',
        charts: ['MALE_ALL', 'MALE_20', 'MALE_30'].map(chartKey => ({
          chartKey,
          songs: [song(1)],
        })),
      },
    })),
  };
});
jest.mock('../src/hooks/usePreference', () => () => ({preference: undefined}));
jest.mock('../src/components', () => ({
  HotTrendingV2: jest.requireActual('../src/components/list/HotTrendingV2')
    .HotTrendingV2,
  EmptyHotTrending: () => null,
}));
jest.mock('../src/components/item/HotTrendingItem', () => ({
  HotTrendingItem: () => null,
}));
jest.mock('../src/utils', () => ({formatDateString: () => ''}));
jest.mock('../src/assets/svg/arrowBottom.svg', () => () => null);
jest.mock('../src/assets/svg/CheckFilled2.svg', () => () => null);

it('핫 트렌딩이 내 나이대 탭으로 열리고 새로고침해도 고른 탭을 지킨다', async () => {
  const qc = new QueryClient({defaultOptions: {queries: {gcTime: 0}}});
  const settle = () =>
    act(async () => {
      await new Promise<void>(resolve => setTimeout(resolve, 20));
    });
  const el = (refreshing: boolean) => (
    <QueryClientProvider client={qc}>
      <HotTrendingModule onPressSongButton={() => {}} refreshing={refreshing} />
    </QueryClientProvider>
  );
  let r: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(el(false));
  });
  await settle();
  expect(useChartV2Store.getState().selectedAgeGroup).toBe('20');
  expect(useChartV2Store.getState().selectedGender).toBe('MALE');

  const textOf = (label: string) =>
    r!.root.findAll(
      n => typeof n.type === 'string' && n.props.children === label,
    )[0];
  const touchable = (label: string) => {
    let n: TestRenderer.ReactTestInstance | null = textOf(label);
    while (n && !n.props.onPress) {
      n = n.parent;
    }
    return n!;
  };
  const underlined = (label: string) =>
    [touchable(label).props.style]
      .flat(2)
      .some((st: any) => st?.borderBottomWidth === 2);
  expect(underlined('20대')).toBe(true);
  expect(underlined('전체')).toBe(false);
  act(() => touchable('30대').props.onPress());
  expect(useChartV2Store.getState().selectedAgeGroup).toBe('30');

  await act(async () => {
    r!.update(el(true));
  });
  await settle();
  expect(useChartV2Store.getState().selectedAgeGroup).toBe('30');
  expect(underlined('30대')).toBe(true);
  act(() => r!.unmount());
  qc.clear();
});
