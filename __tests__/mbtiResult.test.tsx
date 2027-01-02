// jest는 .svg를 변환하지 않는다
jest.mock('../src/assets/svg/whiteLogo.svg', () => 'Svg');
jest.mock('../src/components/module/MbtiFigure', () => ({
  MbtiFigure: () => null,
  GROUP_COLOR: {EH: '#111111', EL: '#222222', IH: '#333333', IL: '#444444'},
}));
jest.mock('../src/components/item/ExploreSongRow', () => ({
  ExploreSongRow: 'ExploreSongRow',
}));
jest.mock('../src/utils/amplitude', () => ({logTrack: jest.fn()}));
jest.mock('../src/utils/toast', () => ({showToast: jest.fn()}));
jest.mock('../src/api/song-api', () => ({getSimilarSongs: jest.fn()}));
const mockSave = jest.fn();
jest.mock('../src/hooks/usePreference', () => () => ({save: mockSave}));
jest.mock('react-native-view-shot', () => ({
  captureRef: jest.fn(() => Promise.resolve('file://card.png')),
}));
jest.mock('react-native-share', () => ({open: jest.fn()}));

import React from 'react';
import {Alert, StyleSheet} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import Share from 'react-native-share';
import MbtiResultScreen from '../src/screens/playground/MbtiResultScreen';
import useMbtiStore from '../src/store/useMbtiStore';
import {getSimilarSongs} from '../src/api/song-api';
import {logTrack} from '../src/utils/amplitude';
import {showToast} from '../src/utils/toast';
import {TYPE_NAME} from '../src/utils/mbti';
import {mainTabNavigations} from '../src/constants';
import {t} from '../src/i18n';

const parent = {navigate: jest.fn()};
const navigation = {replace: jest.fn(), getParent: () => parent};
const similar = getSimilarSongs as jest.Mock;
const open = Share.open as jest.Mock;

const mounted: TestRenderer.ReactTestRenderer[] = [];
const flush = () =>
  act(async () => {
    await new Promise<void>(res => setTimeout(res, 20));
  });
const mount = async () => {
  const client = new QueryClient({
    defaultOptions: {queries: {gcTime: Infinity}},
  });
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(
      <QueryClientProvider client={client}>
        <MbtiResultScreen {...({navigation, route: {}} as any)} />
      </QueryClientProvider>,
    );
  });
  await flush();
  mounted.push(r);
  return r;
};
const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(c => (c.type as string) === 'Text')
    .map(c => [].concat(c.props.children).join(''))
    .join('|');
const button = (r: TestRenderer.ReactTestRenderer, label: string) =>
  r.root.find(
    n =>
      n.props.accessibilityRole === 'button' &&
      n.props.accessibilityLabel === label &&
      !!n.props.onPress &&
      typeof n.type !== 'string',
  );
const press = async (r: TestRenderer.ReactTestRenderer, label: string) => {
  await act(async () => button(r, label).props.onPress());
  await flush();
};

const song = {
  songId: 5,
  songNumber: 123,
  songName: '곡',
  singerName: '가수',
  album: '',
  isMr: false,
};

beforeEach(() => {
  jest.clearAllMocks();
  similar.mockResolvedValue([song]);
  open.mockResolvedValue({});
  mockSave.mockResolvedValue(true);
  useMbtiStore.setState({
    code: 'EHNS',
    percents: [100, 67, 100, 100],
    seeds: [68424, 66508, 62920],
  });
});
afterEach(() => act(() => mounted.splice(0).forEach(r => r.unmount())));

it('코드, 이름, 잘 맞는 유형, 추천곡을 보여 준다', async () => {
  const r = await mount();
  const all = texts(r);
  expect(all).not.toContain('EHNS');
  expect(all).toContain(t(TYPE_NAME.EHNS));
  expect(all).toContain('신나게 · 고음 · 요즘 노래 · 주인공');
  expect(all).toContain(t(TYPE_NAME.EHNT));
  expect(similar).toHaveBeenCalledWith([68424, 66508, 62920], true);
  const row = r.root.findByType('ExploreSongRow' as any);
  act(() => row.props.onPressSong(row.props.song));
  expect(logTrack).toHaveBeenCalledWith('mbti_song_click');
  expect(parent.navigate).toHaveBeenCalledWith(mainTabNavigations.SEARCH, {
    screen: '_SearchSongDetail',
    initial: false,
    params: expect.objectContaining({songId: 5, songNumber: 123}),
  });
});

it.each([
  ['실패', () => similar.mockRejectedValue(new Error('x'))],
  ['빈 배열', () => similar.mockResolvedValue([])],
])('추천곡이 %s이면 안내하고 다시 부른다', async (_, arrange) => {
  arrange();
  const r = await mount();
  expect(texts(r)).toContain('불러오지 못했어요');
  expect(texts(r)).toContain(t(TYPE_NAME.EHNS));
  expect(button(r, '카드 공유')).toBeTruthy();
  await press(r, '다시');
  expect(similar).toHaveBeenCalledTimes(2);
});

it('취향 반영은 눌렀을 때만, 성공하면 한 번만', async () => {
  const r = await mount();
  expect(mockSave).not.toHaveBeenCalled();
  await press(r, '내 취향에 반영');
  expect(mockSave.mock.calls).toEqual([
    [{vocalRange: 'high', preferEasy: false, tags: ['dance']}],
  ]);
  expect(mockSave.mock.calls[0][0]).not.toHaveProperty('singGender');
  expect(logTrack).toHaveBeenCalledWith('mbti_apply_pref');
  expect(button(r, '반영했어요').props.disabled).toBe(true);
  await press(r, '반영했어요');
  expect(mockSave).toHaveBeenCalledTimes(1);
});

it('저장이 끝나기 전에 두 번 눌러도 한 번만 저장한다', async () => {
  let done!: (ok: boolean) => void;
  mockSave.mockReturnValue(new Promise<boolean>(res => (done = res)));
  const r = await mount();
  act(() => {
    button(r, '내 취향에 반영').props.onPress();
    button(r, '내 취향에 반영').props.onPress();
  });
  expect(mockSave).toHaveBeenCalledTimes(1);
  await act(async () => done(true));
});

it('추천곡은 5개까지만 보여 준다', async () => {
  similar.mockResolvedValue(
    Array.from({length: 8}, (_, i) => ({...song, songId: i + 1})),
  );
  const r = await mount();
  expect(r.root.findAllByType('ExploreSongRow' as any)).toHaveLength(5);
});

it('숨긴 곡 자리는 다음 곡이 채운다', async () => {
  similar.mockResolvedValue(
    Array.from({length: 8}, (_, i) => ({...song, songId: i + 1})),
  );
  const r = await mount();
  const rows = () => r.root.findAllByType('ExploreSongRow' as any);
  act(() => rows()[1].props.onHiddenChange(2, true));
  // 숨긴 행은 되돌리기를 알 수 있게 마운트해 둔다(스스로 null을 그린다)
  const shown = () =>
    rows()
      .map(n => n.props.song.songId)
      .filter(id => id !== 2);
  expect(shown()).toEqual([1, 3, 4, 5, 6]);
  expect(rows()).toHaveLength(6);
  act(() => rows()[1].props.onHiddenChange(2, false));
  expect(rows()).toHaveLength(5);
});

it.each([
  ['EHNS', '#111111'],
  ['ILOT', '#444444'],
])('%s의 축 막대와 공유 버튼은 그룹 색이다', async (code, color) => {
  useMbtiStore.setState({code});
  const r = await mount();
  const colored = r.root.findAll(
    n =>
      typeof n.type === 'string' &&
      StyleSheet.flatten(n.props.style)?.backgroundColor === color,
  );
  // 축 막대 4개 + 공유 버튼
  expect(colored).toHaveLength(5);
});

it('축 막대는 양쪽 이름과 왼쪽 비율을 읽어 준다', async () => {
  const r = await mount();
  expect(
    r.root.findAll(
      n =>
        typeof n.type === 'string' &&
        n.props.accessibilityLabel === '고음 67%, 편한 음',
    ),
  ).toHaveLength(1);
});

it('저장에 실패하면 알리고 다시 누를 수 있다', async () => {
  mockSave.mockResolvedValue(false);
  const r = await mount();
  await press(r, '내 취향에 반영');
  expect(showToast).toHaveBeenCalledWith('잠시 후 다시 시도해 주세요');
  expect(logTrack).not.toHaveBeenCalledWith('mbti_apply_pref');
  await press(r, '내 취향에 반영');
  expect(mockSave).toHaveBeenCalledTimes(2);
});

it('공유 시트를 닫으면 조용하고, 다른 오류는 알린다', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const r = await mount();
  open.mockRejectedValueOnce(new Error('User did not share'));
  await press(r, '카드 공유');
  expect(logTrack).toHaveBeenCalledWith('mbti_share', {code: 'EHNS'});
  expect(open).toHaveBeenCalledWith({url: 'file://card.png'});
  expect(alert).not.toHaveBeenCalled();
  open.mockRejectedValueOnce(new Error('boom'));
  await press(r, '카드 공유');
  expect(alert).toHaveBeenCalledWith('공유하지 못했어요');
  alert.mockRestore();
});

it('다시 하기는 문항 화면으로 바꾼다', async () => {
  const r = await mount();
  await press(r, '다시 하기');
  expect(logTrack).toHaveBeenCalledWith('mbti_retry');
  expect(navigation.replace).toHaveBeenCalledWith('_PlaygroundMbti');
});

it('저장된 코드가 깨졌으면 그리지 않고 문항 화면으로 보낸다', async () => {
  useMbtiStore.setState({code: 'XXXX'});
  const r = await mount();
  expect(navigation.replace).toHaveBeenCalledWith('_PlaygroundMbti');
  expect(r.toJSON()).toBeNull();
  expect(similar).not.toHaveBeenCalled();
});
