import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {StyleSheet, Text} from 'react-native';
import FloatingTabBar from '../src/components/navigation/FloatingTabBar';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 20, left: 0, right: 0}),
}));

const names = ['홈', '검색', '보관함', '게시판'];

const setup = (index = 0, focusedOptions: object = {}) => {
  const routes = names.map(name => ({
    key: `${name}-k`,
    name,
    params: undefined,
  }));
  const descriptors = Object.fromEntries(
    routes.map((r, i) => [
      r.key,
      {
        options: {
          tabBarIcon: ({focused}: {focused: boolean}) => (
            <Text>{focused ? 'on' : 'off'}</Text>
          ),
          ...(i === index ? focusedOptions : {}),
        },
      },
    ]),
  );
  const navigation = {
    emit: jest.fn(() => ({defaultPrevented: false})),
    navigate: jest.fn(),
  };
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(
      <FloatingTabBar
        {...({state: {index, routes}, descriptors, navigation} as any)}
      />,
    );
  });
  // Pressable은 여러 겹으로 렌더되므로 onPress를 가진 탭을 라벨 기준으로 하나씩만 남긴다.
  const tabs = () => {
    const all = tree.root.findAll(
      n =>
        n.props.accessibilityRole === 'tab' &&
        typeof n.props.onPress === 'function',
    );
    return all.filter(
      (n, i) =>
        all.findIndex(
          m => m.props.accessibilityLabel === n.props.accessibilityLabel,
        ) === i,
    );
  };
  return {tree, navigation, tabs};
};

test('shows the four tabs and marks the focused one', () => {
  const {tabs, tree} = setup(2);
  const labels = tree.root.findAllByType(Text).map(t => t.props.children);
  for (const n of names) expect(labels).toContain(n);
  const selected = tabs().map(t => t.props.accessibilityState.selected);
  expect(selected).toEqual([false, false, true, false]);
});

test('pressing another tab emits tabPress and navigates', () => {
  const {tabs, navigation} = setup(0);
  act(() => tabs()[3].props.onPress());
  expect(navigation.emit).toHaveBeenCalledWith(
    expect.objectContaining({type: 'tabPress', target: '게시판-k'}),
  );
  expect(navigation.navigate).toHaveBeenCalledWith('게시판', undefined);
});

test('pressing the focused tab does not navigate', () => {
  const {tabs, navigation} = setup(1);
  act(() => tabs()[1].props.onPress());
  expect(navigation.emit).toHaveBeenCalled();
  expect(navigation.navigate).not.toHaveBeenCalled();
});

test('hides when the focused screen asks for no tab bar', () => {
  const {tree} = setup(0, {tabBarStyle: {display: 'none'}});
  expect(tree.toJSON()).toBeNull();
});

test('follows the light theme after switching modes', () => {
  const {applyThemeMode, palettes} = require('../src/constants');
  applyThemeMode('light');
  try {
    const {tree} = setup(0);
    const bar = tree.root.find(n => n.props.accessibilityRole === 'tablist');
    expect(StyleSheet.flatten(bar.props.style).backgroundColor).toBe(
      palettes.light.SURFACE,
    );
  } finally {
    applyThemeMode('dark');
  }
});
