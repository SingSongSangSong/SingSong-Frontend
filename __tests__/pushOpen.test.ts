import * as amplitude from '@amplitude/analytics-react-native';
import {trackPushOpen} from '../src/utils/pushOpen';

jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));

const track = amplitude.track as jest.Mock;
const deepLink = 'singsongsangsong://song/1';

beforeEach(() => track.mockClear());

test('records the kind of the tapped push', () => {
  trackPushOpen({messageId: 'm1', data: {deepLink, kind: 'NEW_SONG'}});

  expect(track.mock.calls).toEqual([['push_open', {kind: 'NEW_SONG'}]]);
});

test('records the same message once', () => {
  const message = {messageId: 'm2', data: {deepLink, kind: 'PEER_CHART'}};
  trackPushOpen(message);
  trackPushOpen(message);

  expect(track).toHaveBeenCalledTimes(1);
});

test('ignores a message without a deep link', () => {
  trackPushOpen({messageId: 'm3', data: {kind: 'NEW_SONG'}});
  trackPushOpen(null);

  expect(track).not.toHaveBeenCalled();
});

test('records an old push without kind as null, even without messageId', () => {
  trackPushOpen({data: {deepLink}});
  trackPushOpen({data: {deepLink}});

  expect(track.mock.calls).toEqual([
    ['push_open', {kind: null}],
    ['push_open', {kind: null}],
  ]);
});
