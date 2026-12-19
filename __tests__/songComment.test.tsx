import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {SongComment} from '../src/components/module/songDetail/SongComment';
import useCommentStore from '../src/store/useCommentStore';
import {getComment} from '../src/api/comment-api';

jest.mock('../src/api/comment-api', () => ({getComment: jest.fn()}));
jest.mock('../src/assets/svg/singsong.svg', () => {
  const {View: V} = require('react-native');
  return (p: object) => <V {...p} />;
});
jest.mock('../src/assets/svg/sangsong.svg', () => {
  const {View: V} = require('react-native');
  return (p: object) => <V {...p} />;
});

const mockGet = getComment as jest.Mock;
const comments = (n: number) => ({
  data: Array.from({length: n}, (_, i) => ({
    commentId: i,
    nickname: `nick${i}`,
    content: `content${i}`,
  })),
});

let mounted: TestRenderer.ReactTestRenderer[] = [];
const render = async (count: number, onPress = jest.fn()) => {
  act(() => useCommentStore.setState({commentCount: count}));
  const client = new QueryClient({
    defaultOptions: {queries: {retry: false, gcTime: Infinity}},
  });
  let r: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={client}>
        <SongComment songId={7} handleOnPressComment={onPress} />
      </QueryClientProvider>,
    );
  });
  // react-query notifies on a timer; flush it inside act
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 20));
  });
  mounted.push(r!);
  return {root: r!.root, onPress};
};
const texts = (root: TestRenderer.ReactTestInstance) =>
  root
    .findAll(
      n => typeof n.type === 'string' && typeof n.props.children === 'string',
    )
    .map(n => n.props.children as string);

describe('SongComment', () => {
  beforeEach(() => mockGet.mockReset());
  afterEach(() => {
    act(() => mounted.forEach(m => m.unmount()));
    mounted = [];
  });

  it('count 0 shows empty state and never fetches', async () => {
    const {root} = await render(0);
    expect(texts(root)).toContain('아직 댓글이 없어요');
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('count 0 shows a visible write button that opens comments', async () => {
    const {root, onPress} = await render(0);
    const button = root.findAll(
      n =>
        n.props.accessibilityRole === 'button' &&
        n.props.accessibilityLabel === '첫 댓글 남기기' &&
        typeof n.props.onPress === 'function',
    )[0];
    expect(texts(root)).toContain('첫 댓글 남기기');
    act(() => button.props.onPress());
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows only the first 3 comments plus the see-all link', async () => {
    mockGet.mockResolvedValue(comments(4));
    const {root} = await render(5);
    const t = texts(root);
    expect(mockGet).toHaveBeenCalledWith('7');
    expect(t.filter(x => x.startsWith('content'))).toHaveLength(3);
    expect(t).toContain('댓글 모두 보기');
  });

  it('survives a failed request', async () => {
    mockGet.mockRejectedValue(new Error('x'));
    const {root} = await render(5);
    expect(texts(root)).toContain('댓글 모두 보기');
  });

  it('refetches the preview when the comment count changes', async () => {
    mockGet.mockResolvedValue(comments(1));
    await render(1);
    expect(mockGet).toHaveBeenCalledTimes(1);
    await act(async () => {
      useCommentStore.setState({commentCount: 2});
      await new Promise<void>(res => setTimeout(res, 20));
    });
    expect(mockGet).toHaveBeenCalledTimes(2);
  });

  it('tap fires handler once', async () => {
    const {root, onPress} = await render(0);
    act(() => {
      root.findAll(n => n.props.onPress)[0].props.onPress();
    });
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
