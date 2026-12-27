jest.mock('../src/components/kono/KonoSongList', () => ({
  __esModule: true,
  default: () => null,
}));
import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {Linking, Text} from 'react-native';
import KonoSheet from '../src/components/kono/KonoSheet';
import {KonoDetail, KonoItem} from '../src/types';

const none = {avg: null, count: 0};
const detail = (over: Partial<KonoDetail> = {}): KonoDetail => ({
  konoId: 1,
  name: '코인왕 강남점',
  address: '서울 강남구 강남대로 1',
  coin: true,
  raters: 12,
  ratings: {
    mic: {avg: 2.4, count: 12},
    echo: {avg: 2.6, count: 10},
    sound: none,
    clean: {avg: 1.2, count: 3},
    newSongs: none,
    wait: {avg: 2.1, count: 5},
  } as Record<KonoItem, {avg: number | null; count: number}>,
  machine: 'TJ',
  songsPer1000: 3,
  phone: '02-123-4567',
  placeUrl: 'http://place.map.kakao.com/1',
  ...over,
});

const render = (props: Partial<React.ComponentProps<typeof KonoSheet>>) => {
  const p = {
    kono: detail(),
    at: {lat: 37.4979, lng: 127.0276},
    isGuest: false,
    canRate: true,
    onRate: jest.fn(),
    onLogin: jest.fn(),
    ...props,
  };
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(<KonoSheet {...p} />);
  });
  const texts = () =>
    r.root
      .findAllByType(Text)
      .map(t => [t.props.children].flat().join(''))
      .join('|');
  const byLabel = (l: string) =>
    r.root.findAll(n => n.props.accessibilityLabel === l);
  const press = (label: string) =>
    act(() => {
      r.root
        .findAll(
          n =>
            n.props.accessibilityRole === 'button' &&
            typeof n.props.onPress === 'function' &&
            n.findAll(
              m =>
                m.type === Text && [m.props.children].flat().join('') === label,
            ).length > 0,
        )[0]
        .props.onPress();
    });
  return {r, p, texts, byLabel, press};
};

beforeEach(() => jest.clearAllMocks());

test('shows each rated item as rounded dots out of 3 and the rater count', () => {
  const {byLabel, texts} = render({});
  expect(byLabel('마이크 3점 중 2점')).not.toHaveLength(0);
  expect(texts()).not.toContain('에코'); // 질문에서 뺐으니 지도에도 안 보인다
  expect(byLabel('청결 3점 중 1점')).not.toHaveLength(0);
  expect(byLabel('음향 평가 없음')).not.toHaveLength(0);
  expect(texts()).toContain('(12명)');
  expect(texts()).toContain('대기 조금');
  expect(texts()).toContain('코인 · TJ');
});

test('no item counts means the empty message, even when raters > 0', () => {
  const ratings = Object.fromEntries(
    ['mic', 'echo', 'sound', 'clean', 'newSongs', 'wait'].map(k => [k, none]),
  ) as KonoDetail['ratings'];
  const {texts} = render({
    kono: detail({ratings, raters: 2, songsPer1000: null}),
  });
  expect(texts()).toContain(
    '아직 평가가 없어요. 근처에서 앱을 켜면 평가할 수 있어요',
  );
  expect(texts()).not.toContain('싱송을 켜 주세요');
  expect(texts()).not.toContain('명)');
});

test('call button only when there is a phone number', () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  const {press, texts} = render({});
  press('전화');
  expect(open).toHaveBeenCalledWith('tel:02-123-4567');
  press('카카오맵');
  expect(open).toHaveBeenCalledWith('http://place.map.kakao.com/1');

  const noPhone = render({kono: detail({phone: null, placeUrl: null})});
  expect(noPhone.texts()).not.toContain('전화');
  expect(noPhone.texts()).not.toContain('카카오맵');
  expect(texts()).toContain('전화');
});

test('a guest gets a login button that calls onLogin', () => {
  const {press, p} = render({isGuest: true, canRate: false});
  press('로그인하고 평가하기');
  expect(p.onLogin).toHaveBeenCalled();
  expect(p.onRate).not.toHaveBeenCalled();
});

test('a member far from the kono gets no rate button', () => {
  const far = render({canRate: false});
  expect(far.texts()).not.toContain('평가하기');
  const near = render({canRate: true});
  near.press('평가하기');
  expect(near.p.onRate).toHaveBeenCalled();
});

test('renders nothing without a kono', () => {
  const {r} = render({kono: null});
  expect(r.toJSON()).toBeNull();
});

// 좁은 폭에서 긴 라벨이 두 줄로 잘렸다.
test('button labels stay on one line and shrink to fit', () => {
  const {r} = render({isGuest: true, canRate: false});
  const label = r.root
    .findAllByType(Text)
    .find(t => t.props.children === '로그인하고 평가하기')!;
  expect(label.props.numberOfLines).toBe(1);
  expect(label.props.adjustsFontSizeToFit).toBe(true);
});

test.each([
  [0, '시간제 요금'],
  [1, '천 원에 1곡 (1곡 1,000원)'],
  [2, '천 원에 2곡 (1곡 500원)'],
  [3, '천 원에 3곡 (1곡 약 330원)'],
  [4, '천 원에 4곡 이상 (1곡 250원 이하)'],
] as const)('price %s shows as %s', (songsPer1000, text) => {
  expect(render({kono: detail({songsPer1000})}).texts()).toContain(text);
});

test('a kono with only a price shows the price, not the empty message', () => {
  const ratings = Object.fromEntries(
    ['mic', 'echo', 'sound', 'clean', 'newSongs', 'wait'].map(k => [k, none]),
  ) as KonoDetail['ratings'];
  const {texts} = render({kono: detail({ratings, raters: 1})});
  expect(texts()).toContain('천 원에 3곡');
  expect(texts()).not.toContain('아직 평가가 없어요');
});

// 가격을 모르는 옛 서버는 칸을 아예 안 보낸다
test.each([null, undefined])('no price (%s) shows no price line', v => {
  const {texts} = render({kono: detail({songsPer1000: v as null})});
  expect(texts()).not.toContain('천 원');
  expect(texts()).not.toContain('시간제');
});

test('길찾기 opens KakaoMap directions to the pin, even without a Kakao place', () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  const {press} = render({
    kono: detail({name: '코인왕, 강남/1호', phone: null, placeUrl: null}),
  });
  press('길찾기');
  // 이름과 좌표를 쉼표로 가르는 주소라 이름 속 쉼표는 뺀다
  expect(open).toHaveBeenCalledWith(
    `https://map.kakao.com/link/to/${encodeURIComponent(
      '코인왕  강남/1호',
    )},37.4979,127.0276`,
  );
});
