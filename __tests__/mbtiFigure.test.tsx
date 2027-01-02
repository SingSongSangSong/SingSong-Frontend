import React from 'react';
import {StyleSheet, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {CODES, TYPE_NAME, groupOf} from '../src/utils/mbti';

// jest는 .svg를 변환하지 않으므로 그림마다 이름 있는 가짜 컴포넌트로 바꾼다.
const mockSvg = (path: string) =>
  jest.doMock(path, () => (p: object) => <View testID={path} {...p} />);
const PROPS = [
  'lightning',
  'lightStick',
  'electricGuitar',
  'megaphoneHands',
  'sunglasses',
  'tambourine',
  'sparklyTie',
  'handClapper',
  'crescentMoon',
  'thumbsUp',
  'brokenHeart',
  'handkerchief',
  'headphones',
  'musicNote',
  'teacup',
  'cassetteTape',
].map(name => `../src/assets/svg/mbti/${name}.svg`);
const SINGSONG = '../src/assets/svg/singsong.svg';
const SANGSONG = '../src/assets/svg/sangsong.svg';
[...PROPS, SINGSONG, SANGSONG].forEach(mockSvg);

const {GROUP_COLOR, MbtiFigure} =
  require('../src/components/module/MbtiFigure') as typeof import('../src/components/module/MbtiFigure');

// CODES 순서와 PROPS 순서가 같다
it.each(CODES.map((code, i) => [code, PROPS[i]]))(
  '%s는 이름·그룹 색·캐릭터·소품을 그린다',
  (code, prop) => {
    let r: TestRenderer.ReactTestRenderer;
    act(() => {
      r = TestRenderer.create(<MbtiFigure code={code} size={200} />);
    });
    const circle = r!.toJSON() as TestRenderer.ReactTestRendererJSON;
    expect(circle.props.accessibilityLabel).toBe(TYPE_NAME[code]);
    expect(StyleSheet.flatten(circle.props.style)).toMatchObject({
      width: 200,
      backgroundColor: GROUP_COLOR[groupOf(code)],
    });
    expect(
      circle.children!.map(
        c =>
          // 소품은 자리를 잡는 View 안에 있다
          (c as any).props.testID ?? (c as any).children[0].props.testID,
      ),
    ).toEqual([code.endsWith('S') ? SINGSONG : SANGSONG, prop]);
  },
);
