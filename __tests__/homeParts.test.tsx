import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {Taglist} from '../src/components/list/Taglist';
import {HomeSearchBar} from '../src/components/module/HomeSearchBar';
import {SectionHeader} from '../src/components/module/SectionHeader';
import {CommentInfoItem} from '../src/components/item/CommentInfoItem';

jest.mock('../src/assets/svg/singsongsangsong.svg', () => {
  const {View: V} = require('react-native');
  return (p: object) => <V testID="characters" {...p} />;
});
jest.mock('../src/assets/svg/commentGray.svg', () => {
  const {View: V} = require('react-native');
  return (p: object) => <V {...p} />;
});
jest.mock('../src/assets/svg/search.svg', () => {
  const {View: V} = require('react-native');
  return (p: object) => <V testID="search-icon" {...p} />;
});

const render = (el: React.ReactElement) => {
  let r: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(el);
  });
  return r!.root;
};
const byText = (root: TestRenderer.ReactTestInstance, t: string) =>
  root.findAll(
    n => typeof n.type === 'string' && String(n.props.children) === t,
  );
const press = (root: TestRenderer.ReactTestInstance, t: string) =>
  act(() => {
    let n: TestRenderer.ReactTestInstance | null = byText(root, t)[0];
    while (n && !n.props.onPress) {
      n = n.parent;
    }
    n!.props.onPress();
  });

const tags = (n: number) => Array.from({length: n}, (_, i) => `태그${i + 1}`);

describe('Taglist', () => {
  it('shows 8 chips folded and all 12 after "전체 보기", then "접기"', () => {
    const root = render(
      <Taglist tags={tags(12)} handleOnTagButton={() => {}} />,
    );
    expect(byText(root, '태그8')).toHaveLength(1);
    expect(byText(root, '태그9')).toHaveLength(0);
    press(root, '전체 보기');
    expect(byText(root, '태그12')).toHaveLength(1);
    expect(byText(root, '접기')).toHaveLength(1);
    expect(byText(root, '전체 보기')).toHaveLength(0);
  });

  it('has no toggle with 8 or fewer tags', () => {
    const root = render(
      <Taglist tags={tags(5)} handleOnTagButton={() => {}} />,
    );
    expect(byText(root, '태그5')).toHaveLength(1);
    expect(byText(root, '전체 보기')).toHaveLength(0);
  });

  it('reports the pressed tag', () => {
    const fn = jest.fn();
    const root = render(<Taglist tags={['발라드송']} handleOnTagButton={fn} />);
    press(root, '발라드송');
    expect(fn).toHaveBeenCalledWith('발라드송');
  });
});

describe('HomeSearchBar', () => {
  it.each(['노래 제목 / 가수 / 노래방 번호', '오늘은 뭐 부를까?'])(
    'pressing "%s" calls onPress once',
    t => {
      const fn = jest.fn();
      const root = render(<HomeSearchBar onPress={fn} />);
      press(root, t);
      expect(fn).toHaveBeenCalledTimes(1);
    },
  );
});

describe('SectionHeader', () => {
  it('fires onPressAction from the action label', () => {
    const fn = jest.fn();
    const root = render(
      <SectionHeader title="제목" actionLabel="전체 보기" onPressAction={fn} />,
    );
    press(root, '전체 보기');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('has no button without actionLabel', () => {
    const root = render(<SectionHeader title="제목" />);
    expect(byText(root, '제목')).toHaveLength(1);
    expect(root.findAll(n => !!n.props.onPress)).toHaveLength(0);
  });
});

describe('CommentInfoItem', () => {
  it('is one text line without song name and still fires its press handler', () => {
    const fn = jest.fn();
    const root = render(
      <CommentInfoItem
        songName="가시"
        singerName="버즈"
        songNumber={14684}
        onCommentPress={fn}
        nickname="닉"
        content="좋아요"
        createdAt="2026-12-01T00:00:00"
        likes={0}
        isLiked={false}
      />,
    );
    expect(byText(root, '좋아요')[0].props.numberOfLines).toBe(1);
    expect(byText(root, '가시')).toHaveLength(0);
    press(root, '좋아요');
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
