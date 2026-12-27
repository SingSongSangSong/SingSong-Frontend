jest.mock('react-native-youtube-iframe', () => 'YoutubePlayer');
jest.mock('../src/assets/svg/whiteLogo.svg', () => 'WhiteLogoIcon');
jest.mock('../src/api/song-api', () => ({
  getSongs: jest.fn(() => new Promise(() => {})),
}));
jest.mock('../src/hooks/useSing', () => ({
  __esModule: true,
  default: () => ({sung: false, toggle: jest.fn()}),
}));
jest.mock('../src/hooks/useUnknown', () => ({
  __esModule: true,
  default: () => ({unknown: false, toggle: jest.fn()}),
}));
jest.mock('../src/utils/keepActions', () => ({
  addKeep: jest.fn(),
  removeKeep: jest.fn(),
}));
jest.mock('../src/utils', () => ({
  logButtonClick: jest.fn(),
  logTrack: jest.fn(),
  showToast: jest.fn(),
}));
jest.mock('../src/components', () => ({CustomModal: 'CustomModal'}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
jest.mock('../src/utils/toast', () => ({showToast: jest.fn()}));
jest.mock('../src/api/sung-api', () => ({putMyKey: jest.fn()}));

import React from 'react';
import {StyleSheet} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {applyLang} from '../src/i18n';
import useBigNumberStore from '../src/store/useBigNumberStore';
import {SongInfo2} from '../src/components/module/songDetail/SongInfo2';

it('song detail puts 불렀어요 left of 몰라요 in one row', async () => {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <SongInfo2
        songId={1}
        songNumber={1}
        songName="s"
        singerName="a"
        album=""
        melonLink=""
        isMr={false}
        lyricsVideoId=""
        handleOnPressComment={jest.fn()}
      />,
    );
  });
  const row = r.root.find(
    n => typeof n.type === 'string' && n.props.testID === 'sing-unknown-row',
  );
  expect(StyleSheet.flatten(row.props.style).flexDirection).toBe('row');
  const labels = row
    .findAll(n => typeof n.type === 'string' && n.props.accessibilityLabel)
    .map(n => n.props.accessibilityLabel);
  expect(labels).toEqual(['불렀어요', '몰라요로 표시']);
});

const {getSongs} = require('../src/api/song-api');
const {Alert, Linking} = require('react-native');

const mount = async (data: object, lyricsVideoId = '') => {
  getSongs.mockResolvedValueOnce({data: {commentCount: 0, ...data}});
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <SongInfo2
        songId={1}
        songNumber={1}
        songName="제목"
        singerName="가수"
        album=""
        melonLink=""
        isMr={false}
        lyricsVideoId={lyricsVideoId}
        handleOnPressComment={jest.fn()}
      />,
    );
  });
  return r;
};
const player = (r: TestRenderer.ReactTestRenderer) =>
  r.root.findAll(n => n.type === ('YoutubePlayer' as any));
const byLabel = (r: TestRenderer.ReactTestRenderer, label: string) =>
  r.root.findAll(
    n => n.props.accessibilityLabel === label && !!n.props.onPress,
  );

it('switches between lyrics and karaoke video when both exist', async () => {
  const r = await mount({lyricsVideoId: 'L', tjVideoId: 'T'}, 'L');
  expect(player(r)[0].props.videoId).toBe('L');
  await act(async () => byLabel(r, '노래방 영상')[0].props.onPress());
  expect(player(r)[0].props.videoId).toBe('T');
  expect(byLabel(r, '가사 영상').length).toBeGreaterThan(0);
  expect(byLabel(r, '노래방 영상').length).toBe(0);
});

it('plays tj directly without a switch when only tj exists', async () => {
  const r = await mount({lyricsVideoId: '', tjVideoId: 'T'});
  expect(player(r)[0].props.videoId).toBe('T');
  expect(byLabel(r, '노래방 영상').length).toBe(0);
});

it('offers YouTube search when no video, alerts when it cannot open', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('x'));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const r = await mount({lyricsVideoId: '', tjVideoId: ''});
  expect(player(r).length).toBe(0);
  await act(async () => {
    await byLabel(r, '유튜브에서 찾기')[0].props.onPress();
  });
  expect(open).toHaveBeenCalledWith(
    'https://www.youtube.com/results?search_query=' +
      encodeURIComponent('제목 가수'),
  );
  expect(alert).toHaveBeenCalledWith('유튜브를 열 수 없어요');
});

it('shows my key once the song info is loaded, also from an old server without it', async () => {
  const saved = await mount({myKey: -2});
  expect(byLabel(saved, '제목 내 키 -2').length).toBeGreaterThan(0);
  const old = await mount({});
  expect(byLabel(old, '제목 내 키 적기').length).toBeGreaterThan(0);
});

it('외국어 곡 화면의 번호를 누르면 크게 보인다', async () => {
  applyLang('en');
  try {
    const r = await mount({songNumber: 48570});
    const pill = r.root.findAll(
      n =>
        n.props.accessibilityLabel === '48570 Show the number large' &&
        n.props.onPress,
    )[0];
    act(() => pill.props.onPress());
    expect(useBigNumberStore.getState().song).toMatchObject({
      songId: 1,
      songNumber: 48570,
      songName: '제목',
      singerName: '가수',
    });
  } finally {
    applyLang('ko');
    useBigNumberStore.setState({song: null});
  }
});
