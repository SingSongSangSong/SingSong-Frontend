import React from 'react';
import {StyleSheet} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {CODES, TYPE_NAME, groupOf} from '../src/utils/mbti';
import {GROUP_COLOR, MbtiFigure} from '../src/components/module/MbtiFigure';

const render = (code: (typeof CODES)[number]) => {
  let r: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(<MbtiFigure code={code} size={200} />);
  });
  return r!.toJSON() as TestRenderer.ReactTestRendererJSON;
};

it.each(CODES)('%s는 이름·그룹 색·그림을 그린다', code => {
  const img = render(code);
  expect(img.props.accessibilityLabel).toBe(TYPE_NAME[code]);
  expect(StyleSheet.flatten(img.props.style)).toMatchObject({
    width: 200,
    backgroundColor: GROUP_COLOR[groupOf(code)],
  });
  expect(JSON.stringify(img.props.source)).toContain(`${code}.webp`);
});
