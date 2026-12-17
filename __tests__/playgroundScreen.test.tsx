jest.mock('../src/hooks/usePlayground', () => ({
  __esModule: true,
  default: () => mockBoard.current,
}));
jest.mock('../src/hooks/useGuestLogin', () => ({
  __esModule: true,
  default: () => ({isGuest: false, goLogin: jest.fn()}),
}));
jest.mock('../src/api/game-api', () => ({
  getQuizToday: jest.fn(),
  getWorldcupThemes: jest.fn(),
}));
jest.mock('@react-navigation/native', () => ({useFocusEffect: jest.fn()}));
jest.mock('react-native-popover-view', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('../src/utils', () => ({logPageView: jest.fn()}));
jest.mock('../src/components', () => ({PostList: () => null}));
jest.mock('../src/components/message/EmptyState', () => ({
  EmptyState: () => null,
}));
jest.mock('../src/assets/svg/sangsong2.svg', () => 'Svg');
jest.mock('../src/assets/svg/pencil.svg', () => 'Svg');
jest.mock('../src/assets/svg/refresh.svg', () => 'Svg');
jest.mock('../src/assets/svg/moreVertical.svg', () => 'Svg');

const mockBoard: {current: object} = {current: {}};

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import PlaygroundScreen from '../src/screens/playground/PlaygroundScreen';
import {getQuizToday, getWorldcupThemes} from '../src/api/game-api';

const board = (over: object) => ({
  isFetching: false,
  isFetchingPosts: false,
  postsError: null,
  posts: undefined,
  isLengthZero: false,
  focusOnRefresh: jest.fn(),
  onRefresh: jest.fn(),
  handleOnPressWritePost: jest.fn(),
  ...over,
});

const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');

const render = async () => {
  const props: any = {
    navigation: {push: jest.fn(), setOptions: jest.fn()},
    route: {name: '_Playground'},
  };
  const qc = new QueryClient({defaultOptions: {queries: {gcTime: Infinity}}});
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={qc}>
        <PlaygroundScreen {...props} />
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 0));
  });
  return r;
};

beforeEach(() => {
  (getQuizToday as jest.Mock).mockResolvedValue({
    date: '2026-12-15',
    opened: 0,
    answered: 0,
    correct: 0,
    finished: false,
    streak: 0,
    rank: 0,
  });
  (getWorldcupThemes as jest.Mock).mockResolvedValue([]);
});

it('shows the game cards when the board is empty', async () => {
  mockBoard.current = board({isLengthZero: true, posts: []});
  const r = await render();
  expect(texts(r)).toContain('오늘의 퀴즈');
  act(() => r.unmount());
});

it('shows the game cards when the board fails to load', async () => {
  mockBoard.current = board({postsError: new Error('x')});
  const r = await render();
  expect(texts(r)).toContain('오늘의 퀴즈');
  act(() => r.unmount());
});

it('shows no cards during the initial loading spinner', async () => {
  mockBoard.current = board({isFetchingPosts: true});
  const r = await render();
  expect(texts(r)).not.toContain('오늘의 퀴즈');
  act(() => r.unmount());
});
