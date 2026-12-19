jest.mock('../src/utils/keepActions', () => ({addKeep: jest.fn()}));
jest.mock('../src/api/queryClient', () => ({invalidateQueries: jest.fn()}));
jest.mock('../src/api/pick-api', () => ({getPick: jest.fn()}));
jest.mock('../src/api/explore-api', () => ({
  postSing: jest.fn(),
  deleteSing: jest.fn(),
}));
jest.mock('../src/api/unknown-api', () => ({postUnknown: jest.fn()}));
const mockGoLogin = jest.fn();
let mockGuest = false;
jest.mock('../src/hooks/useGuestLogin', () => () => ({
  isGuest: mockGuest,
  goLogin: mockGoLogin,
}));
jest.mock('../src/utils', () => ({
  logButtonClick: jest.fn(),
  logPageView: jest.fn(),
  showToast: jest.fn(),
}));

import React from 'react';
import {StyleSheet} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import SongPickScreen from '../src/screens/playground/SongPickScreen';
import {getPick} from '../src/api/pick-api';
import {postUnknown} from '../src/api/unknown-api';
import {postSing, deleteSing} from '../src/api/explore-api';

const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');
let qc: QueryClient;
const mount = async (params?: object) => {
  qc = new QueryClient({defaultOptions: {queries: {retry: false}}});
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={qc}>
        <SongPickScreen {...({route: {name: 'p', params}} as any)} />
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 20));
  });
  return r;
};

afterEach(() => qc.clear());

describe('SongPickScreen', () => {
  it('shows the empty message when no song matches', async () => {
    (getPick as jest.Mock).mockResolvedValue([]);
    const r = await mount();
    expect(texts(r)).toContain('조건에 맞는 곡이 없어요');
    expect(texts(r)).not.toContain('뽑기 돌리기');
  });

  it('offers the spin button when songs exist', async () => {
    (getPick as jest.Mock).mockResolvedValue([
      {
        rank: 1,
        songId: 1,
        songName: 'S',
        singerName: 'A',
        songNumber: 9,
        album: '',
      },
    ]);
    const r = await mount();
    expect(texts(r)).toContain('뽑기 돌리기');
    expect(texts(r)).toContain('나온 곡은 무조건 부르기!');
  });

  describe('몰라요', () => {
    const songs = [1, 2].map(i => ({
      rank: i,
      songId: i,
      songName: `S${i}`,
      singerName: 'A',
      songNumber: i,
      album: '',
    }));
    const press = async (r: TestRenderer.ReactTestRenderer, label: string) => {
      const n = r.root.find(
        x => x.props.accessibilityLabel === label && x.props.onPress,
      );
      await act(async () => {
        n.props.onPress();
      });
    };
    const spinToResult = async (r: TestRenderer.ReactTestRenderer) => {
      jest.useFakeTimers(); // mount()가 실제 타이머를 쓰므로 그 뒤에 켠다
      await act(async () => {
        jest.advanceTimersByTime(50); // 칩 변경 뒤 쿼리 반영
      });
      await press(
        r,
        texts(r).includes('다시 뽑기') ? '다시 뽑기' : '뽑기 돌리기',
      );
      await act(async () => {
        jest.advanceTimersByTime(1300);
      });
    };
    beforeEach(() => {
      jest.clearAllMocks();
      mockGuest = false;
      (getPick as jest.Mock).mockResolvedValue(songs);
    });
    afterEach(() => jest.useRealTimers());

    it('member: double tap posts once and the song stays out after a chip round-trip', async () => {
      let done!: () => void;
      (postUnknown as jest.Mock).mockReturnValue(
        new Promise<void>(res => (done = res)),
      );
      const r = await mount();
      await spinToResult(r);
      const shown = texts(r).includes('S1') ? 1 : 2;
      await press(r, '몰라요');
      await press(r, '몰라요');
      expect(postUnknown).toHaveBeenCalledTimes(1);
      await act(async () => {
        done();
      });
      await press(r, '발라드');
      await press(r, '전체');
      for (let i = 0; i < 10; i++) {
        await spinToResult(r);
        expect(texts(r)).not.toContain(`S${shown}`);
      }
    });

    it('guest: goes to login without posting', async () => {
      mockGuest = true;
      const r = await mount();
      await spinToResult(r);
      await press(r, '몰라요');
      expect(mockGoLogin).toHaveBeenCalledTimes(1);
      expect(postUnknown).not.toHaveBeenCalled();
    });

    describe('불렀어요 (one-way)', () => {
      it('guest: goes to login without posting', async () => {
        mockGuest = true;
        const r = await mount();
        await spinToResult(r);
        await press(r, '불렀어요');
        expect(mockGoLogin).toHaveBeenCalledTimes(1);
        expect(postSing).not.toHaveBeenCalled();
      });

      it('member: posts once, shows done, and later taps do nothing', async () => {
        let done!: () => void;
        (postSing as jest.Mock).mockReturnValue(
          new Promise<void>(res => (done = res)),
        );
        const r = await mount();
        await spinToResult(r);
        await press(r, '불렀어요');
        await press(r, '불렀어요'); // in flight
        expect(postSing).toHaveBeenCalledTimes(1);
        await act(async () => {
          done();
        });
        expect(texts(r)).toContain('불렀어요 ✓');
        await press(r, '불렀어요 ✓'); // after success
        expect(postSing).toHaveBeenCalledTimes(1);
        expect(deleteSing).not.toHaveBeenCalled();
      });

      it('member: failure goes back to tappable', async () => {
        (postSing as jest.Mock).mockRejectedValueOnce(new Error('x'));
        const r = await mount();
        await spinToResult(r);
        await press(r, '불렀어요');
        expect(texts(r)).not.toContain('불렀어요 ✓');
        await press(r, '불렀어요');
        expect(postSing).toHaveBeenCalledTimes(2);
      });
    });
  });

  it('puts 불렀어요 | 몰라요 in a row below 다시 뽑기', async () => {
    (getPick as jest.Mock).mockResolvedValue([
      {
        rank: 1,
        songId: 1,
        songName: 'S1',
        singerName: 'A',
        songNumber: 1,
        album: '',
      },
    ]);
    const r = await mount();
    jest.useFakeTimers();
    await act(async () => {
      jest.advanceTimersByTime(50);
    });
    await act(async () => {
      r.root
        .find(
          x => x.props.accessibilityLabel === '뽑기 돌리기' && x.props.onPress,
        )
        .props.onPress();
    });
    await act(async () => {
      jest.advanceTimersByTime(1300);
    });
    jest.useRealTimers();
    const row = r.root.find(
      n => typeof n.type === 'string' && n.props.testID === 'sing-unknown-row',
    );
    expect(StyleSheet.flatten(row.props.style).flexDirection).toBe('row');
    const labels = (root: TestRenderer.ReactTestInstance) =>
      root
        .findAll(n => typeof n.type === 'string' && n.props.accessibilityLabel)
        .map(n => n.props.accessibilityLabel);
    expect(labels(row)).toEqual(['불렀어요', '몰라요']);
    expect(labels(r.root)).toContain('다시 뽑기');
    expect(labels(row)).not.toContain('다시 뽑기');
  });

  it('starts on the genre passed in and offers 듀엣 and 고음 chips', async () => {
    (getPick as jest.Mock).mockClear().mockResolvedValue([]);
    const r = await mount({genre: 'duet'});
    expect(getPick).toHaveBeenCalledWith('duet', 'any');
    const chip = (l: string) =>
      r.root.find(x => x.props.accessibilityLabel === l && x.props.onPress);
    expect(chip('듀엣').props.accessibilityState).toEqual({selected: true});
    await act(async () => chip('고음').props.onPress());
    expect(getPick).toHaveBeenCalledWith('high', 'any');
  });
});
