jest.mock('../src/assets/svg/whiteLogo.svg', () => () => null);
jest.mock('react-native-view-shot', () => ({captureRef: jest.fn()}));
jest.mock('react-native-share', () => ({
  __esModule: true,
  default: {open: jest.fn()},
}));
jest.mock('../src/api/card-api', () => ({getMyCard: jest.fn()}));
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
import {ActivityIndicator, Alert} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {captureRef} from 'react-native-view-shot';
import Share from 'react-native-share';
import MyCardScreen from '../src/screens/playground/MyCardScreen';
import {getMyCard} from '../src/api/card-api';
import {applyLang} from '../src/i18n';

const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');
const navigate = jest.fn();
let qc: QueryClient;
const mount = async () => {
  qc = new QueryClient({defaultOptions: {queries: {retry: false}}});
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={qc}>
        <MyCardScreen
          {...({navigation: {getParent: () => ({navigate})}} as any)}
        />
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 20));
  });
  return r;
};
const press = async (r: TestRenderer.ReactTestRenderer, label: string) => {
  const n = r.root.find(
    x => x.props.accessibilityLabel === label && x.props.onPress,
  );
  await act(async () => {
    await n.props.onPress();
  });
};
const has = (r: TestRenderer.ReactTestRenderer, label: string) =>
  r.root.findAll(x => x.props.accessibilityLabel === label && x.props.onPress)
    .length > 0;

const card = {
  ready: true,
  nickname: '발라드 감성 가수',
  oneLine: '조용히 감성에 젖는 타입',
  genres: [
    {name: '발라드', ratio: 0.45},
    {name: '댄스', ratio: 0.55},
  ],
  artists: ['가수1', '가수2', '가수3'],
  topSongs: [1, 2, 3].map(i => ({
    songId: i,
    songName: `곡${i}`,
    singerName: `가수${i}`,
    album: '',
  })),
  sungCount: 12,
  keptCount: 48,
};

beforeEach(() => {
  jest.clearAllMocks();
  mockGuest = false;
});
afterEach(() => qc.clear());

describe('MyCardScreen', () => {
  it('guest sees login prompt and no fetch', async () => {
    mockGuest = true;
    (getMyCard as jest.Mock).mockResolvedValue(card);
    const r = await mount();
    expect(texts(r)).toContain('로그인하면 내 노래방 카드를 만들 수 있어요');
    expect(getMyCard).not.toHaveBeenCalled();
    await press(r, '로그인');
    expect(mockGoLogin).toHaveBeenCalled();
  });

  it('고른 언어로 카드를 받고 서버의 한국어 장르도 옮긴다', async () => {
    (getMyCard as jest.Mock).mockResolvedValue(card);
    applyLang('en');
    try {
      const r = await mount();
      expect(getMyCard).toHaveBeenCalledWith('en');
      expect(texts(r)).toContain('Ballads');
    } finally {
      applyLang('ko');
    }
  });

  it('not ready shows guidance and goes to explore tab', async () => {
    (getMyCard as jest.Mock).mockResolvedValue({
      ...card,
      ready: false,
      genres: [],
      artists: [],
      topSongs: [],
      sungCount: 0,
      keptCount: 0,
      nickname: '',
    });
    const r = await mount();
    expect(texts(r)).toContain(
      "보관함에 곡을 담거나 노래방에서 '불렀어요'를 누르면 카드가 만들어져요",
    );
    expect(has(r, '이미지로 공유하기')).toBe(false);
    await press(r, '탐색하러 가기');
    expect(navigate).toHaveBeenCalledWith('검색');
  });

  it('ready shows the card', async () => {
    (getMyCard as jest.Mock).mockResolvedValue(card);
    const r = await mount();
    const t = texts(r);
    for (const s of [
      '발라드 감성 가수',
      '조용히 감성에 젖는 타입',
      '발라드 45%',
      '가수1',
      '가수3',
      '곡1',
      '곡3',
      '불렀어요 12곡 · 보관함 48곡',
      '싱송생송',
      '싱송생송 · 내 노래방 카드',
      '많이 고른 장르',
      '자주 고른 가수',
    ]) {
      expect(t).toContain(s);
    }
    expect(t).not.toContain('@');
  });

  it('shows a spinner while loading', async () => {
    (getMyCard as jest.Mock).mockReturnValue(new Promise(() => {}));
    const r = await mount();
    expect(r.root.findAllByType(ActivityIndicator).length).toBe(1);
  });

  it('hides genre section when genres are empty', async () => {
    (getMyCard as jest.Mock).mockResolvedValue({...card, genres: []});
    const r = await mount();
    expect(texts(r)).not.toContain('많이 고른 장르');
  });

  it('error shows retry', async () => {
    (getMyCard as jest.Mock).mockRejectedValue(new Error('x'));
    const r = await mount();
    expect(texts(r)).toContain('카드를 불러오지 못했어요');
    (getMyCard as jest.Mock).mockResolvedValue(card);
    await press(r, '다시 시도');
    await act(async () => {
      await new Promise<void>(res => setTimeout(res, 20));
    });
    expect(texts(r)).toContain('발라드 감성 가수');
  });

  it('shares the captured image', async () => {
    (getMyCard as jest.Mock).mockResolvedValue(card);
    (captureRef as jest.Mock).mockResolvedValue('file:///c.png');
    (Share.open as jest.Mock).mockResolvedValue({});
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const r = await mount();
    await press(r, '이미지로 공유하기');
    expect(captureRef).toHaveBeenCalledWith(expect.anything(), {
      format: 'png',
      quality: 1,
    });
    expect(Share.open).toHaveBeenCalledWith({url: 'file:///c.png'});
    expect(alert).not.toHaveBeenCalled();
  });

  it('stays silent when the user cancels', async () => {
    (getMyCard as jest.Mock).mockResolvedValue(card);
    (captureRef as jest.Mock).mockResolvedValue('file:///c.png');
    (Share.open as jest.Mock).mockRejectedValue({
      message: 'User did not share',
    });
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const r = await mount();
    await press(r, '이미지로 공유하기');
    expect(alert).not.toHaveBeenCalled();
  });

  it('alerts on other share errors', async () => {
    (getMyCard as jest.Mock).mockResolvedValue(card);
    (captureRef as jest.Mock).mockRejectedValue(new Error('boom'));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const r = await mount();
    await press(r, '이미지로 공유하기');
    expect(alert).toHaveBeenCalledWith('공유하지 못했어요');
  });
});
