import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {EmptyState} from '../src/components/message/EmptyState';

// jest는 .svg를 변환하지 않으므로 그림마다 이름 있는 가짜 컴포넌트로 바꾼다.
jest.mock('../src/assets/svg/singsong.svg', () => {
  const {View} = require('react-native');
  return (p: object) => <View testID="singsong" {...p} />;
});
jest.mock('../src/assets/svg/sangsong.svg', () => {
  const {View} = require('react-native');
  return (p: object) => <View testID="sangsong" {...p} />;
});

const render = (el: React.ReactElement) => {
  let r: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(el);
  });
  return r!.root;
};

it('shows the message with the blue character at height 80 by default', () => {
  const root = render(<EmptyState message="댓글이 없어요" />);
  const texts = root.findAll(n => n.props.children === '댓글이 없어요');
  expect(texts.length).toBeGreaterThan(0);
  const art = root.findByProps({testID: 'singsong'});
  expect(art.props.height).toBe(80);
  expect(root.findAllByProps({testID: 'sangsong'})).toHaveLength(0);
});

it('uses the yellow character and the given size', () => {
  const root = render(
    <EmptyState message="없음" character="sangsong" size={70} />,
  );
  expect(root.findByProps({testID: 'sangsong'}).props.height).toBe(70);
  expect(root.findAllByProps({testID: 'singsong'})).toHaveLength(0);
});
