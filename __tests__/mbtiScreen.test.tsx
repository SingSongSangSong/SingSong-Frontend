// jest는 .svg를 변환하지 않는다
jest.mock('../src/assets/svg/singsong.svg', () => 'Svg');
jest.mock('../src/assets/svg/sangsong.svg', () => 'Svg');
jest.mock('../src/components/module/MbtiFigure', () => ({
  MbtiFigure: () => null,
}));
jest.mock('../src/utils/amplitude', () => ({logTrack: jest.fn()}));

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import MbtiScreen from '../src/screens/playground/MbtiScreen';
import useMbtiStore from '../src/store/useMbtiStore';
import {logTrack} from '../src/utils/amplitude';

let beforeRemove: (e: any) => void;
const navigation = {
  replace: jest.fn(),
  setOptions: jest.fn(),
  addListener: jest.fn((_: string, fn: (e: any) => void) => {
    beforeRemove = fn;
    return jest.fn();
  }),
};

const texts = (n: TestRenderer.ReactTestInstance) =>
  n
    .findAll(c => (c.type as string) === 'Text')
    .map(c => [].concat(c.props.children).join(''))
    .join('|');
const mount = () => {
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(
      <MbtiScreen {...({navigation, route: {}} as any)} />,
    );
  });
  return r;
};
const buttons = (r: TestRenderer.ReactTestRenderer) =>
  r.root.findAll(
    n => n.props.accessibilityRole === 'button' && !!n.props.onPress,
    {deep: false},
  );
const press = (r: TestRenderer.ReactTestRenderer, i = 0) =>
  act(() => buttons(r)[i].props.onPress());
const wait = () =>
  act(() => {
    jest.advanceTimersByTime(350);
  });
const answer = (r: TestRenderer.ReactTestRenderer, times: number) => {
  for (let i = 0; i < times; i++) {
    press(r);
    wait();
  }
};
const back = (type = 'GO_BACK') => {
  const e = {data: {action: {type}}, preventDefault: jest.fn()};
  act(() => beforeRemove(e));
  return e.preventDefault;
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  useMbtiStore.setState({code: null, percents: null, seeds: []});
});
afterEach(() => jest.useRealTimers());

it('시작해서 12번 고르면 결과를 저장하고 결과 화면으로 바꾼다', () => {
  const r = mount();
  press(r);
  answer(r, 12);
  expect(useMbtiStore.getState().code).toBe('EHNS');
  expect(navigation.replace).toHaveBeenCalledTimes(1);
  expect(navigation.replace).toHaveBeenCalledWith('_PlaygroundMbtiResult');
  expect((logTrack as jest.Mock).mock.calls).toEqual([
    ['mbti_start'],
    ...Array.from({length: 12}, (_, i) => ['mbti_answer', {no: i + 1}]),
    ['mbti_complete', {code: 'EHNS'}],
  ]);
  expect(back('REPLACE')).not.toHaveBeenCalled();
});

it('푸는 동안에는 밀어서 뒤로를 끄고 시작 화면에서는 켠다', () => {
  const r = mount();
  expect(navigation.setOptions).toHaveBeenLastCalledWith({
    gestureEnabled: true,
  });
  press(r);
  expect(navigation.setOptions).toHaveBeenLastCalledWith({
    gestureEnabled: false,
  });
  back();
  expect(navigation.setOptions).toHaveBeenLastCalledWith({
    gestureEnabled: true,
  });
});

it('고른 뒤 350ms 동안은 다시 누를 수 없다', () => {
  const r = mount();
  press(r);
  press(r);
  expect(buttons(r).every(b => b.props.disabled)).toBe(true);
  wait();
  expect(texts(r.root)).toContain('2 / 12');
  expect(buttons(r).some(b => b.props.disabled)).toBe(false);
});

it('곡 문항은 제목과 가수를 보여 준다', () => {
  const r = mount();
  press(r);
  answer(r, 4);
  expect(texts(r.root)).toContain('작은 것들을 위한 시|방탄소년단');
});

it('도중에 나가면 이전 결과를 그대로 둔다', () => {
  useMbtiStore.setState({code: 'ILOT'});
  const r = mount();
  press(r);
  answer(r, 3);
  press(r);
  act(() => r.unmount());
  wait();
  expect(useMbtiStore.getState().code).toBe('ILOT');
  expect(navigation.replace).not.toHaveBeenCalled();
});

it('뒤로는 앞 문항, 1번에서는 시작 화면, 시작 화면에서는 닫는다', () => {
  const r = mount();
  press(r);
  answer(r, 1);
  press(r); // 잠금 중에 뒤로 가면 고른 것은 버린다
  expect(back()).toHaveBeenCalled();
  wait();
  expect(texts(r.root)).toContain('1 / 12');
  expect(back('POP')).toHaveBeenCalled();
  expect(texts(r.root)).toContain('나는 노래방에서 어떤 타입?');
  expect(back()).not.toHaveBeenCalled();
});
