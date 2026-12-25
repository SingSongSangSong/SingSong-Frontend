import React from 'react';
import {Image, StyleSheet, TouchableOpacity, View} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {SongRow} from '../src/components/item/SongRow';

jest.mock('../src/assets/svg/whiteLogo.svg', () => {
  const {View: V} = require('react-native');
  return (p: object) => <V testID="logo" {...p} />;
});

const render = (el: React.ReactElement) => {
  let r: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(el);
  });
  return r!.root;
};
const hasText = (root: TestRenderer.ReactTestInstance, t: string) =>
  root.findAll(n => String(n.props.children) === t).length > 0;

// testID는 가짜 컴포넌트와 그 안의 View에 함께 붙으므로 실제 호스트 노드만 센다.
const hosts = (root: TestRenderer.ReactTestInstance, id: string) =>
  root.findAllByProps({testID: id}).filter(n => typeof n.type === 'string');

const base = {songId: 1, songNumber: 14684, songName: '가시', singerName: '버즈'};

it('shows title, artist, number and rank', () => {
  const root = render(<SongRow {...base} rank={1} />);
  ['가시', '버즈', '14684', '1'].forEach(t =>
    expect(hasText(root, t)).toBe(true),
  );
});

it('falls back to the logo when album is empty or missing', () => {
  [
    render(<SongRow {...base} album="" />),
    render(<SongRow {...base} />),
  ].forEach(root => {
    expect(hosts(root, 'logo')).toHaveLength(1);
    expect(root.findAllByType(Image)).toHaveLength(0);
  });
});

it('uses the album image when given', () => {
  const uri = 'https://cdnimg.melon.co.kr/x.jpg';
  const root = render(<SongRow {...base} album={uri} />);
  expect(root.findByType(Image).props.source.uri).toBe(uri);
});

it('keeps long text on one line', () => {
  const root = render(<SongRow {...base} />);
  ['가시', '버즈'].forEach(t =>
    expect(
      root.find(n => String(n.props.children) === t).props.numberOfLines,
    ).toBe(1),
  );
});

it('renders trailing and calls onPress', () => {
  const onPress = jest.fn();
  const root = render(
    <SongRow {...base} trailing={<View testID="star" />} onPress={onPress} />,
  );
  expect(hosts(root, 'star')).toHaveLength(1);
  act(() => root.findAllByType(TouchableOpacity)[0].props.onPress());
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('shows MR, LIVE, NEW tags only when set', () => {
  const none = render(<SongRow {...base} />);
  ['MR', 'LIVE', 'NEW'].forEach(t => expect(hasText(none, t)).toBe(false));
  const all = render(<SongRow {...base} isMr isLive isNew />);
  ['MR', 'LIVE', 'NEW'].forEach(t => expect(hasText(all, t)).toBe(true));
});

it('keeps the info text on one line', () => {
  const root = render(<SongRow {...base} info="★ 3 · 댓글 2" />);
  expect(
    root.find(n => String(n.props.children) === '★ 3 · 댓글 2').props
      .numberOfLines,
  ).toBe(1);
});

it('insets the row 16dp from both screen edges', () => {
  const root = render(<SongRow {...base} testID="row" />);
  const style = StyleSheet.flatten(hosts(root, 'row')[0].props.style);
  expect([style.paddingLeft, style.paddingRight]).toEqual([16, 16]);
});

describe('reason chips', () => {
  it('renders one chip per reason', () => {
    const root = render(
      <SongRow {...base} reasons={['동경과 비슷', '인기', '쉬움']} />,
    );
    expect(hosts(root, 'reason-chip')).toHaveLength(3);
    expect(hasText(root, '동경과 비슷')).toBe(true);
  });

  it('shows only the first 3 of 4 reasons', () => {
    const root = render(<SongRow {...base} reasons={['a', 'b', 'c', 'd']} />);
    expect(hosts(root, 'reason-chip')).toHaveLength(3);
    expect(hasText(root, 'd')).toBe(false);
  });

  it('no reasons renders like before', () => {
    [undefined, []].forEach(reasons => {
      const root = render(<SongRow {...base} reasons={reasons} />);
      expect(hosts(root, 'reason-chip')).toHaveLength(0);
    });
    const json = (el: React.ReactElement) => {
      let r: TestRenderer.ReactTestRenderer;
      act(() => {
        r = TestRenderer.create(el);
      });
      return JSON.stringify(r!.toJSON());
    };
    expect(json(<SongRow {...base} reasons={[]} />)).toBe(
      json(<SongRow {...base} />),
    );
  });

  it('keeps chips on one line', () => {
    const root = render(<SongRow {...base} reasons={['긴 라벨']} />);
    expect(
      root.find(n => String(n.props.children) === '긴 라벨').props
        .numberOfLines,
    ).toBe(1);
  });
});
