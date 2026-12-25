jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (k: string) => mockStore.get(k) ?? null),
    setItem: jest.fn(async (k: string, v: string) => {
      mockStore.set(k, v);
    }),
  },
}));
jest.mock('react-native-permissions', () => ({
  check: jest.fn(),
  request: jest.fn(),
  PERMISSIONS: {
    IOS: {LOCATION_WHEN_IN_USE: 'ios.loc'},
    ANDROID: {ACCESS_FINE_LOCATION: 'android.loc'},
  },
  RESULTS: {GRANTED: 'granted', DENIED: 'denied', BLOCKED: 'blocked'},
}));
jest.mock('../src/api/kono-api', () => ({
  getKonos: jest.fn(),
  getMyKonoRating: jest.fn(),
  rateKono: jest.fn(),
}));
jest.mock('../src/store/GuestStore', () => () => ({
  getGuestState: async () => mockGuest.current,
}));
jest.mock('../src/utils/toast', () => ({showToast: jest.fn()}));

const mockStore = new Map<string, string>();
const mockGuest = {current: false};

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {AppState, Text} from 'react-native';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import Geolocation from '@react-native-community/geolocation';
import {check, request} from 'react-native-permissions';
import {getKonos, getMyKonoRating, rateKono} from '../src/api/kono-api';
import {showToast} from '../src/utils/toast';
import useKonoPrompt from '../src/hooks/useKonoPrompt';
import KonoPromptCard from '../src/components/kono/KonoPromptCard';
import {KONO_QUESTIONS, nextQuestion, promptKey} from '../src/utils/konoPrompt';
import {KonoPin} from '../src/types';

const ME = {latitude: 37.4979, longitude: 127.0276};
const pin = (over: Partial<KonoPin>): KonoPin => ({
  konoId: 1,
  name: '코인왕 강남점',
  lat: ME.latitude,
  lng: ME.longitude,
  coin: true,
  rated: false,
  ...over,
});
const NEAR = pin({konoId: 7, lat: ME.latitude + 0.00044}); // about 49m north
const FAR = pin({konoId: 8, name: '먼 코노', lat: ME.latitude + 0.002});

const getPos = Geolocation.getCurrentPosition as jest.Mock;

const Probe = () => {
  const {kono, dismiss} = useKonoPrompt();
  return kono ? <KonoPromptCard kono={kono} onClose={dismiss} /> : null;
};

const flush = () =>
  act(async () => {
    await new Promise<void>(res => setTimeout(res, 0));
  });

const mounted: TestRenderer.ReactTestRenderer[] = [];
const mount = async () => {
  const qc = new QueryClient();
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={qc}>
        <Probe />
      </QueryClientProvider>,
    );
  });
  await flush();
  mounted.push(r);
  jest.spyOn(qc, 'invalidateQueries');
  const texts = () =>
    r.root
      .findAllByType(Text)
      .map(t => [t.props.children].flat().join(''))
      .join('|');
  const tap = (label: string) =>
    act(async () => {
      r.root
        .findAll(
          n =>
            n.props.accessibilityRole === 'button' &&
            n.props.accessibilityLabel === label &&
            typeof n.props.onPress === 'function',
        )[0]
        .props.onPress();
    });
  return {r, qc, texts, tap};
};

// The handler the hook gave AppState.addEventListener('change', ...).
const foreground = async () => {
  const calls = (AppState.addEventListener as jest.Mock).mock.calls;
  await act(async () => calls[calls.length - 1][1]('active'));
  await flush();
};

beforeEach(() => {
  jest.clearAllMocks();
  mockStore.clear();
  mockGuest.current = false;
  (check as jest.Mock).mockResolvedValue('granted');
  getPos.mockImplementation(ok => ok({coords: ME}));
  (getKonos as jest.Mock).mockResolvedValue({
    konos: [FAR, NEAR],
    truncated: false,
  });
  (rateKono as jest.Mock).mockResolvedValue(undefined);
  (getMyKonoRating as jest.Mock).mockResolvedValue(false);
});

afterEach(() => {
  act(() => mounted.splice(0).forEach(r => r.unmount()));
});

describe('nextQuestion', () => {
  const keys = (coin: boolean | null) => {
    const done = new Set<string>();
    const out: string[] = [];
    for (let q = nextQuestion(done, coin); q; ) {
      out.push(q.key);
      done.add(q.key);
      q = nextQuestion(done, coin);
    }
    return out;
  };

  test('asks in the spec order and ends with coin and price', () => {
    expect(keys(null)).toEqual([
      'mic',
      'sound',
      'clean',
      'newSongs',
      'wait',
      'machine',
      'isCoin',
      'songsPer1000',
    ]);
  });

  test('a place that is not coin is not asked for its price', () => {
    expect(keys(false)).not.toContain('isCoin');
    expect(keys(false)).not.toContain('songsPer1000');
  });

  test('skips the coin question when coin is known', () => {
    expect(keys(true)).not.toContain('isCoin');
    expect(keys(true)).toHaveLength(7);
  });

  test('labels and choices', () => {
    expect(KONO_QUESTIONS.map(q => q.label)).toEqual([
      '마이크 어때요?',
      '음향 어때요?',
      '깨끗해요?',
      '최신곡 잘 들어와요?',
      '대기 있었어요?',
      '어떤 기계예요?',
      '여기 코인 노래방 맞아요?',
      '천 원에 몇 곡이에요?',
    ]);
    expect(KONO_QUESTIONS[0].choices).toEqual([
      {label: '😣', value: 1},
      {label: '😐', value: 2},
      {label: '😆', value: 3},
    ]);
    // 최신곡은 얼굴 대신 말로: 늦어요 1 · 보통 2 · 잘 들어와요 3
    expect(KONO_QUESTIONS[3].choices).toEqual([
      {label: '늦어요', value: 1},
      {label: '보통', value: 2},
      {label: '잘 들어와요', value: 3},
    ]);
    expect(KONO_QUESTIONS[4].choices.map(c => c.label)).toEqual([
      '없음',
      '조금',
      '많음',
    ]);
    expect(KONO_QUESTIONS[5].choices).toEqual([
      {label: 'TJ', value: 'TJ'},
      {label: '금영', value: 'KY'},
      {label: '둘 다', value: 'BOTH'},
    ]);
    expect(KONO_QUESTIONS[6].choices).toEqual([
      {label: '네', value: true},
      {label: '아니요', value: false},
    ]);
    expect(KONO_QUESTIONS[7].choices).toEqual([
      {label: '1곡', value: 1},
      {label: '2곡', value: 2},
      {label: '3곡', value: 3},
      {label: '4곡 이상', value: 4},
      {label: '시간제', value: 0},
    ]);
  });
});

test('promptKey uses the KST date', () => {
  // 2026-12-18 15:30 UTC is already 12-19 in Korea
  expect(promptKey(7, new Date('2026-12-18T15:30:00Z'))).toBe(
    'konoPrompt:7:2026-12-19',
  );
  expect(promptKey(7, new Date('2026-12-18T14:59:00Z'))).toBe(
    'konoPrompt:7:2026-12-18',
  );
});

test('a member with permission 49m from a kono gets the card, and the key is saved', async () => {
  const {texts} = await mount();
  expect(texts()).toContain('지금 코인왕 강남점이세요?');
  expect(texts()).toContain('마이크 어때요?');
  expect(getKonos).toHaveBeenCalledWith(
    {minLat: 37.48, maxLat: 37.51, minLng: 127.01, maxLng: 127.04},
    false,
  );
  expect(mockStore.get(promptKey(7, new Date()))).toBeTruthy();
});

test('a kono I already rated is never asked again on home', async () => {
  (getMyKonoRating as jest.Mock).mockResolvedValue(true);
  const {r} = await mount();
  expect(getMyKonoRating).toHaveBeenCalledWith(7);
  expect(r.toJSON()).toBeNull();
});

test('if the rated check fails, no card (asked again next foreground)', async () => {
  (getMyKonoRating as jest.Mock).mockRejectedValue(new Error('500'));
  const {r} = await mount();
  expect(r.toJSON()).toBeNull();
  expect(mockStore.get(promptKey(7, new Date()))).toBeUndefined();
});

test('a guest gets no card and the location is never read', async () => {
  mockGuest.current = true;
  const {r} = await mount();
  expect(r.toJSON()).toBeNull();
  expect(getPos).not.toHaveBeenCalled();
});

test('denied permission: no card, no location read, no permission request', async () => {
  (check as jest.Mock).mockResolvedValue('denied');
  const {r} = await mount();
  expect(r.toJSON()).toBeNull();
  expect(getPos).not.toHaveBeenCalled();
  expect(request).not.toHaveBeenCalled();
});

test('a failed location read shows nothing and throws nothing', async () => {
  getPos.mockImplementation((_ok, fail) => fail({code: 3}));
  const {r} = await mount();
  expect(r.toJSON()).toBeNull();
  expect(getKonos).not.toHaveBeenCalled();
});

test('the second foreground of the same day shows no card', async () => {
  const {r, tap} = await mount();
  await tap('닫기');
  expect(r.toJSON()).toBeNull();
  await foreground();
  expect(getKonos).toHaveBeenCalledTimes(2);
  expect(r.toJSON()).toBeNull();
});

test('the first tap saves mic and moves on to sound', async () => {
  const {texts, tap} = await mount();
  await tap('좋아요');
  expect(rateKono).toHaveBeenCalledWith(7, {mic: 3});
  expect(texts()).toContain('음향 어때요?');
});

test('answers refresh the map once, when the card closes', async () => {
  const {qc, tap} = await mount();
  await tap('좋아요');
  await tap('보통');
  // each refetch of the detail calls Kakao live, so not after every answer
  expect(qc.invalidateQueries).not.toHaveBeenCalled();
  await tap('닫기');
  await flush();
  expect(qc.invalidateQueries).toHaveBeenCalledTimes(2);
  expect(qc.invalidateQueries).toHaveBeenCalledWith({queryKey: ['kono', 7]});
  expect(qc.invalidateQueries).toHaveBeenCalledWith({queryKey: ['konos']});
});

test('closing without a saved answer refreshes nothing', async () => {
  const {qc, tap} = await mount();
  await tap('닫기');
  await flush();
  expect(qc.invalidateQueries).not.toHaveBeenCalled();
});

test('opening the card (e.g. 평가하기 on the map) marks the kono as asked today', async () => {
  const r = TestRenderer.create(
    <QueryClientProvider client={new QueryClient()}>
      <KonoPromptCard
        kono={{konoId: 9, name: '맵 코노', coin: true}}
        onClose={() => {}}
      />
    </QueryClientProvider>,
  );
  mounted.push(r);
  await flush();
  expect(mockStore.get(promptKey(9, new Date()))).toBe('1');
});

test('a failed save toasts once and still moves on', async () => {
  (rateKono as jest.Mock).mockRejectedValue(new Error('net'));
  const {texts, tap} = await mount();
  await tap('보통');
  await tap('보통');
  expect(texts()).toContain('깨끗해요?');
  expect(showToast).toHaveBeenCalledTimes(1);
});

test('after the last question it thanks and closes after 1.5s', async () => {
  const {r, texts, tap} = await mount();
  for (const label of ['좋아요', '좋아요', '좋아요', '잘 들어와요', '없음']) {
    await tap(label);
  }
  await tap('TJ'); // coin is known, so the price is next
  jest.useFakeTimers();
  await tap('3곡');
  expect(rateKono).toHaveBeenLastCalledWith(7, {songsPer1000: 3});
  expect(texts()).toContain('고마워요!');
  act(() => jest.advanceTimersByTime(1500));
  jest.useRealTimers();
  expect(r.toJSON()).toBeNull();
});

test.each([
  ['네', '천 원에 몇 곡이에요?'],
  ['아니요', '고마워요!'],
])('answering coin with %s leads to %s', async (label, next) => {
  (getKonos as jest.Mock).mockResolvedValue({
    konos: [{...NEAR, coin: null}],
    truncated: false,
  });
  const {texts, tap} = await mount();
  for (const l of ['좋아요', '좋아요', '좋아요', '보통', '없음', 'TJ']) {
    await tap(l);
  }
  expect(texts()).toContain('여기 코인 노래방 맞아요?');
  await tap(label);
  expect(texts()).toContain(next);
});
