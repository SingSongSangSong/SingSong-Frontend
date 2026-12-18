import {videoPlan, youtubeSearchUrl} from '../src/utils/video';

it('videoPlan picks the initial video and whether to switch', () => {
  expect(videoPlan('a', 'b')).toEqual({initial: 'lyrics', canSwitch: true});
  expect(videoPlan('', 'b')).toEqual({initial: 'tj', canSwitch: false});
  expect(videoPlan('a', '')).toEqual({initial: 'lyrics', canSwitch: false});
  expect(videoPlan('', '')).toEqual({initial: null, canSwitch: false});
  expect(videoPlan(undefined, undefined)).toEqual({
    initial: null,
    canSwitch: false,
  });
});

it('youtubeSearchUrl encodes title and artist', () => {
  expect(youtubeSearchUrl('사랑 & 전쟁 #1', 'A/B')).toBe(
    'https://www.youtube.com/results?search_query=' +
      encodeURIComponent('사랑 & 전쟁 #1 A/B'),
  );
});
