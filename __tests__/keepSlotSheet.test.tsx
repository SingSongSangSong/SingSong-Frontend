jest.mock('../src/api/member-api', () => ({putMarketingConsent: jest.fn()}));
jest.mock('../src/hooks/useGuestLogin', () => ({
  __esModule: true,
  default: () => ({isGuest: false, goLogin: jest.fn()}),
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: require('react-native').View,
}));
jest.mock('../src/api/keepList-api', () => ({}));
jest.mock('../src/navigations/rootNavigation', () => ({
  navigateToKonoMap: jest.fn(),
}));
import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import KeepListNameSheet from '../src/components/message/KeepListNameSheet';
import {navigateToKonoMap} from '../src/navigations/rootNavigation';

jest.setTimeout(30000);

it('shows the kono limit instead of the name form', async () => {
  const onClose = jest.fn();
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <KeepListNameSheet
        visible
        title="새 보관함"
        onSubmit={jest.fn()}
        onClose={onClose}
        limit={{
          used: 1,
          allowed: 1,
          ratedKonos: 0,
          konosPerSlot: 5,
          nextSlotIn: 5,
        }}
      />,
    );
  });
  expect(r.root.findAllByProps({testID: 'keep-name-input'})).toHaveLength(0);
  expect(r.root.findByProps({testID: 'keep-slot-limit'}).props.children).toBe(
    '코노 5곳 더 평가하면 보관함을 하나 더 만들 수 있어요 (0/5)',
  );
  await act(async () =>
    r.root.findByProps({testID: 'keep-slot-map'}).props.onPress(),
  );
  expect(onClose).toHaveBeenCalled();
  expect(navigateToKonoMap).toHaveBeenCalled();
});
