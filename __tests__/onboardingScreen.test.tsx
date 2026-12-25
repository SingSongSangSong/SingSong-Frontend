jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));
jest.mock('../src/utils/toast', () => ({showToast: jest.fn()}));
jest.mock('../src/utils/keepActions', () => ({addFirstSongs: jest.fn()}));
jest.mock('../src/api/song-api', () => ({
  getSingNow: jest.fn(),
  getV2Chart: jest.fn(),
}));
jest.mock('../src/api/keep-api', () => ({getKeepV2: jest.fn()}));
jest.mock('../src/api/member-api', () => ({
  getMemberPreference: jest.fn(),
  putMemberPreference: jest.fn(),
}));
jest.mock('../src/store/useMemberStore', () => ({
  __esModule: true,
  default: (sel: (s: {provider: string}) => unknown) => sel({provider: 'X'}),
}));
jest.mock('../src/assets/svg/arrowLeft.svg', () => 'Svg');
jest.mock('../src/assets/svg/delete.svg', () => 'Svg');

import React from 'react';
import {BackHandler} from 'react-native';
import * as amplitude from '@amplitude/analytics-react-native';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import TestRenderer, {act} from 'react-test-renderer';
import {getKeepV2} from '../src/api/keep-api';
import {getMemberPreference, putMemberPreference} from '../src/api/member-api';
import {getSingNow, getV2Chart} from '../src/api/song-api';
import OnboardingScreen from '../src/screens/auth/OnboardingScreen';
import {addFirstSongs} from '../src/utils/keepActions';
import {showToast} from '../src/utils/toast';

const song = (id: number, isKeep = false) => ({
  songId: id,
  songNumber: 1000 + id,
  songName: `노래${id}`,
  singerName: `가수${id}`,
  album: '',
  isMr: false,
  isKeep,
});
const range = (from: number, n: number) =>
  Array.from({length: n}, (_, i) => song(from + i));
const recs = (songs: object[]) =>
  (getSingNow as jest.Mock).mockResolvedValue({songs, needsTaste: false});
const chart = (songs: object[], chartKey = 'MIXED_ALL') =>
  (getV2Chart as jest.Mock).mockResolvedValue({
    data: {gender: '', ageGroup: '', charts: [{chartKey, songs}]},
  });

const flush = () =>
  act(async () => {
    await new Promise<void>(r => setTimeout(r, 20));
  });

let back: (() => unknown) | undefined;
const mounted: TestRenderer.ReactTestRenderer[] = [];
beforeEach(() => {
  jest.clearAllMocks();
  back = undefined;
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, fn) => {
    const press = () => fn({} as never);
    back = press;
    return {
      remove: () => {
        if (back === press) {
          back = undefined;
        }
      },
    };
  });
  (getMemberPreference as jest.Mock).mockResolvedValue({answered: false});
  (putMemberPreference as jest.Mock).mockResolvedValue({});
  (addFirstSongs as jest.Mock).mockResolvedValue(undefined);
  (getKeepV2 as jest.Mock).mockResolvedValue({data: {songs: []}});
  recs(range(1, 8));
  chart([]);
});
afterEach(() => act(() => mounted.splice(0).forEach(r => r.unmount())));

const open = async (from: 'signup' | 'home' = 'signup') => {
  const navigation = {replace: jest.fn(), goBack: jest.fn()} as any;
  const client = new QueryClient({
    defaultOptions: {queries: {retry: false, gcTime: Infinity}},
  });
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={client}>
        <OnboardingScreen
          navigation={navigation}
          route={{key: 'o', name: 'Onboarding', params: {from}} as any}
        />
      </QueryClientProvider>,
    );
  });
  mounted.push(r);
  await flush();
  const find = (label: string) =>
    r.root.findAll(
      n =>
        typeof n.type !== 'string' &&
        n.props.accessibilityLabel === label &&
        n.props.onPress,
    )[0];
  return {
    navigation,
    find,
    text: () =>
      r.root
        .findAll(n => (n.type as string) === 'Text')
        .map(n => [].concat(n.props.children).join(''))
        .join('|'),
    press: async (label: string) => {
      await act(async () => {
        await find(label).props.onPress();
      });
      await flush();
    },
  };
};

it('taste → songs → goal fills the taste and the keep list', async () => {
  const s = await open();
  expect(s.text()).toContain('어떤 노래 자주 불러요?');
  expect(s.find('다음').props.disabled).toBe(true);
  await s.press('여자 노래');
  await s.press('발라드');
  await s.press('다음');
  expect(putMemberPreference).toHaveBeenCalledWith({
    vocalRange: null,
    preferEasy: null,
    tags: ['ballads'],
    singGender: 'female',
  });

  expect(s.text()).toContain('부를 줄 아는 노래를 골라요');
  await s.press('노래1 가수1');
  await s.press('노래3 가수3');
  await s.press('노래3 가수3'); // 다시 누르면 빠진다
  await s.press('노래2 가수2');
  await s.press('2곡 담기');
  expect(addFirstSongs).toHaveBeenCalledWith([1, 2]);

  expect(s.text()).toContain('지금 뭐 할까요?');
  await s.press('친구랑 있어요');
  expect(s.navigation.replace).toHaveBeenCalledWith('Main', {
    screen: '놀이터',
  });
  expect((amplitude.track as jest.Mock).mock.calls).toEqual([
    [
      'onboarding_step',
      {from: 'signup', step: 1, action: 'next', tags: ['ballads']},
    ],
    ['onboarding_step', {from: 'signup', step: 2, action: 'next', count: 2}],
    ['onboarding_step', {from: 'signup', step: 3, action: 'friends'}],
  ]);
});

it('allows at most three moods', async () => {
  const s = await open();
  for (const label of ['발라드', '신나는', '이별', '힙합']) {
    await s.press(label);
  }
  expect(s.find('이별').props.accessibilityState).toEqual({selected: true});
  expect(s.find('힙합').props.accessibilityState).toEqual({selected: false});
});

it.each([
  ['코노예요', '홈'],
  ['코노 찾는 중이에요', '코노지도'],
  ['그냥 둘러볼게요', '홈'],
])('skipping both steps still opens the goals: %s', async (label, screen) => {
  const s = await open();
  await s.press('건너뛰기');
  await s.press('건너뛰기');
  expect(putMemberPreference).not.toHaveBeenCalled();
  expect(addFirstSongs).not.toHaveBeenCalled();
  await s.press(label);
  expect(s.navigation.replace).toHaveBeenCalledWith('Main', {screen});
});

it('at the kono: opens the keep list with the numbers just kept', async () => {
  const s = await open();
  await s.press('건너뛰기');
  await s.press('노래1 가수1');
  await s.press('1곡 담기');
  await s.press('코노예요');
  expect(s.navigation.replace).toHaveBeenCalledWith('Main', {
    screen: '보관함',
  });
});

it('at the kono: opens home when the chosen songs were skipped, not kept', async () => {
  const s = await open();
  await s.press('건너뛰기');
  await s.press('노래1 가수1');
  await s.press('건너뛰기');
  await s.press('코노예요');
  expect(s.navigation.replace).toHaveBeenCalledWith('Main', {
    screen: '홈',
  });
});

it('goes on when the taste or the songs cannot be saved', async () => {
  (putMemberPreference as jest.Mock).mockRejectedValue(new Error('500'));
  (addFirstSongs as jest.Mock).mockRejectedValue(new Error('500'));
  const s = await open();
  await s.press('발라드');
  await s.press('다음');
  await s.press('노래1 가수1');
  await s.press('1곡 담기');
  expect(showToast).toHaveBeenCalled();
  expect(s.text()).toContain('지금 뭐 할까요?');
});

it('offers the chart of the chosen gender when there are no picks', async () => {
  recs([]);
  (getMemberPreference as jest.Mock).mockResolvedValue({singGender: 'male'});
  chart(
    [{...song(70), singerName: undefined, artistName: '차트가수'}],
    'MALE_ALL',
  );
  const s = await open('home');
  await s.press('노래70 차트가수');
  await s.press('1곡 담기');
  expect(addFirstSongs).toHaveBeenCalledWith([70]);
});

it('can be passed when no songs load', async () => {
  (getSingNow as jest.Mock).mockRejectedValue(new Error('500'));
  (getV2Chart as jest.Mock).mockRejectedValue(new Error('500'));
  const s = await open();
  await s.press('건너뛰기');
  expect(s.text()).toContain('노래를 불러오지 못했어요');
  await s.press('다음');
  expect(s.text()).toContain('지금 뭐 할까요?');
});

it('keeps earlier picks across pages, then asks for new songs', async () => {
  const s = await open('home');
  await s.press('노래1 가수1');
  await s.press('다른 곡 보기');
  expect(s.text()).not.toContain('노래1|');
  await s.press('노래8 가수8');
  expect(s.find('2곡 담기')).toBeTruthy();
  recs(range(20, 3));
  await s.press('다른 곡 보기');
  expect(getSingNow).toHaveBeenCalledTimes(2);
  expect(s.text()).toContain('노래20');
  await s.press('2곡 담기');
  expect(addFirstSongs).toHaveBeenCalledWith([1, 8]);
});

it('leaves out songs that are already kept', async () => {
  recs([song(1, true), song(2)]);
  const s = await open('home');
  expect(s.find('노래1 가수1')).toBeUndefined();
  expect(s.find('노래2 가수2')).toBeTruthy();
});

it('leaves kept songs out of the chart too', async () => {
  recs([]);
  (getKeepV2 as jest.Mock).mockResolvedValue({data: {songs: [song(70)]}});
  chart([
    {...song(70), artistName: '차트가수'},
    {...song(71), artistName: '차트가수'},
  ]);
  const s = await open('home');
  expect(s.find('노래70 차트가수')).toBeUndefined();
  expect(s.find('노래71 차트가수')).toBeTruthy();
});

it('shows the first songs again after changing the taste', async () => {
  const s = await open();
  await s.press('건너뛰기');
  await s.press('다른 곡 보기');
  recs(range(30, 3));
  await s.press('취향 고르기로 돌아가기');
  await s.press('발라드');
  await s.press('다음');
  expect(s.text()).toContain('노래30');
});

it('saves once when the button is tapped twice', async () => {
  let done!: () => void;
  (addFirstSongs as jest.Mock).mockReturnValue(
    new Promise<void>(r => (done = r)),
  );
  const s = await open('home');
  await s.press('노래1 가수1');
  const {onPress} = s.find('1곡 담기').props;
  await act(async () => {
    onPress();
    onPress();
    done();
  });
  expect(addFirstSongs).toHaveBeenCalledTimes(1);
});

it('opened from home: starts at the songs and returns home', async () => {
  const s = await open('home');
  expect(s.text()).toContain('부를 줄 아는 노래를 골라요');
  expect(s.find('건너뛰기')).toBeUndefined();
  await s.press('노래1 가수1');
  await s.press('1곡 담기');
  expect(s.navigation.goBack).toHaveBeenCalledTimes(1);
  expect(s.navigation.replace).not.toHaveBeenCalled();
});

it('opened from home: stays with the picks when saving fails', async () => {
  (addFirstSongs as jest.Mock).mockRejectedValue(new Error('500'));
  const s = await open('home');
  await s.press('노래1 가수1');
  await s.press('1곡 담기');
  expect(showToast).toHaveBeenCalled();
  expect(s.navigation.goBack).not.toHaveBeenCalled();
  expect(s.find('1곡 담기').props.disabled).toBe(false);
});

it('android back: songs → taste, goals → home, first step is left alone', async () => {
  const s = await open();
  expect(back).toBeUndefined();
  await s.press('건너뛰기');
  await act(async () => {
    expect(back!()).toBe(true);
  });
  expect(s.text()).toContain('어떤 노래 자주 불러요?');
  await s.press('건너뛰기');
  await s.press('건너뛰기');
  await act(async () => {
    expect(back!()).toBe(true);
  });
  expect(s.navigation.replace).toHaveBeenCalledWith('Main', {screen: '홈'});
});
