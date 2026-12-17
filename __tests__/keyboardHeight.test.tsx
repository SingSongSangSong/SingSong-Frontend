import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {Keyboard, Platform, Text} from 'react-native';
import useKeyboardHeight from '../src/hooks/useKeyboardHeight';

const handlers: Record<string, (e?: any) => void> = {};
const removed: string[] = [];
jest.spyOn(Keyboard, 'addListener').mockImplementation(((
  name: string,
  fn: (e?: any) => void,
) => {
  handlers[name] = fn;
  return {remove: () => removed.push(name)};
}) as any);

const Probe = () => <Text>{useKeyboardHeight()}</Text>;
const shown = (r: TestRenderer.ReactTestRenderer) =>
  r.root.findByType(Text).props.children;

beforeEach(() => {
  for (const k of Object.keys(handlers)) {
    delete handlers[k];
  }
  removed.length = 0;
});

it('follows the iOS keyboard height and resets on hide', () => {
  let r: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(<Probe />);
  });
  expect(shown(r!)).toBe(0);
  act(() => handlers.keyboardWillShow({endCoordinates: {height: 336}}));
  expect(shown(r!)).toBe(336);
  act(() => handlers.keyboardWillHide());
  expect(shown(r!)).toBe(0);
  act(() => r!.unmount());
  expect(removed.sort()).toEqual(['keyboardWillHide', 'keyboardWillShow']);
});

it('stays 0 on Android, where adjustResize already shrinks the window', () => {
  const os = Platform.OS;
  Platform.OS = 'android';
  try {
    act(() => {
      TestRenderer.create(<Probe />);
    });
    expect(Object.keys(handlers)).toEqual([]);
  } finally {
    Platform.OS = os;
  }
});
