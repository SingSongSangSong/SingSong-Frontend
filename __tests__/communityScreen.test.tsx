jest.mock('../src/hooks/usePlayground', () => ({
  __esModule: true,
  default: () => mockBoard.current,
}));
jest.mock('../src/hooks/useGuestLogin', () => ({
  __esModule: true,
  default: () => ({isGuest: false, goLogin: jest.fn()}),
}));
jest.mock('@react-navigation/native', () => ({useFocusEffect: jest.fn()}));
jest.mock('react-native-popover-view', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('../src/utils', () => ({logPageView: jest.fn()}));
jest.mock('../src/components', () => ({
  PostList: ({posts}: {posts: unknown[]}) => {
    const {Text} = require('react-native');
    return <Text>{`posts:${posts.length}`}</Text>;
  },
}));
jest.mock('../src/components/message/EmptyState', () => ({
  EmptyState: ({message}: {message: string}) => {
    const {Text} = require('react-native');
    return <Text>{message}</Text>;
  },
}));
jest.mock('../src/assets/svg/sangsong2.svg', () => 'Svg');
jest.mock('../src/assets/svg/pencil.svg', () => 'Svg');
jest.mock('../src/assets/svg/refresh.svg', () => 'Svg');
jest.mock('../src/assets/svg/moreVertical.svg', () => 'Svg');

const mockBoard: {current: object} = {current: {}};

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import CommunityScreen from '../src/screens/playground/CommunityScreen';

const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');

const render = (over: object) => {
  mockBoard.current = {
    isFetching: false,
    isFetchingPosts: false,
    postsError: null,
    isLengthZero: false,
    focusOnRefresh: jest.fn(),
    onRefresh: jest.fn(),
    handleOnPressWritePost: jest.fn(),
    ...over,
  };
  const props: any = {
    navigation: {setOptions: jest.fn()},
    route: {name: '_PlaygroundCommunity'},
  };
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(<CommunityScreen {...props} />);
  });
  return r;
};

it('lists all posts with a write button', () => {
  const r = render({posts: [1, 2, 3, 4, 5]});
  expect(texts(r)).toContain('posts:5');
  expect(texts(r)).toContain('글쓰기');
  act(() => r.unmount());
});

it('shows the empty state', () => {
  const r = render({posts: [], isLengthZero: true});
  expect(texts(r)).toContain('아직 작성된 게시글이 없어요');
  act(() => r.unmount());
});

it('shows the error message', () => {
  const r = render({postsError: new Error('x')});
  expect(texts(r)).toContain('게시글을 불러오는 중 오류가 발생했어요.');
  act(() => r.unmount());
});
