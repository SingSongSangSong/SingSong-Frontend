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

import React from 'react';
import {StyleSheet} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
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
