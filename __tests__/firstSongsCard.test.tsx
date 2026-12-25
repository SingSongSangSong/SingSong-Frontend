jest.mock('../src/api/keep-api', () => ({getKeepV2: jest.fn()}));

import React from 'react';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import TestRenderer, {act} from 'react-test-renderer';
import {getKeepV2} from '../src/api/keep-api';
import {FirstSongsCard} from '../src/components/module/FirstSongsCard';

const open = async () => {
  const onPress = jest.fn();
  const client = new QueryClient({
    defaultOptions: {queries: {retry: false, gcTime: Infinity}},
  });
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={client}>
        <FirstSongsCard onPress={onPress} />
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 20));
  });
  const button = r.root.findAll(
    n =>
      typeof n.type !== 'string' &&
      n.props.onPress &&
      n.props.accessibilityLabel,
  )[0]?.props;
  act(() => r.unmount());
  return {button, onPress};
};
const kept = (n: number) =>
  (getKeepV2 as jest.Mock).mockResolvedValue({
    data: {songs: Array.from({length: n}, (_, i) => ({songId: i + 1}))},
  });

it('asks for the first three songs and says how many are left', async () => {
  kept(1);
  const {button, onPress} = await open();
  expect(button.accessibilityLabel).toBe('부를 노래 3곡 담기, 1곡 담음');
  button.onPress();
  expect(onPress).toHaveBeenCalled();
});

it('is gone from three songs on', async () => {
  kept(3);
  expect((await open()).button).toBeUndefined();
});

it('does not show while the count is unknown', async () => {
  (getKeepV2 as jest.Mock).mockRejectedValue(new Error('500'));
  expect((await open()).button).toBeUndefined();
});
