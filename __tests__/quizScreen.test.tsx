jest.mock('../src/api/game-api', () => ({
  getQuizToday: jest.fn(),
  openQuizQuestion: jest.fn(),
  answerQuizQuestion: jest.fn(),
  getQuizRanking: jest.fn(),
}));
jest.mock('../src/utils', () => ({
  logButtonClick: jest.fn(),
  logPageView: jest.fn(),
}));

import React from 'react';
import {Dimensions, Image, ScrollView, Share, StyleSheet} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import QuizScreen from '../src/screens/playground/QuizScreen';
import QuizResultScreen from '../src/screens/playground/QuizResultScreen';
import {
  answerQuizQuestion,
  getQuizRanking,
  getQuizToday,
  openQuizQuestion,
} from '../src/api/game-api';
import {quizShareText} from '../src/utils/game';

const today = (over = {}) => ({
  date: '2026-12-15',
  opened: 0,
  answered: 0,
  correct: 0,
  finished: false,
  streak: 3,
  rank: 0,
  ...over,
});
const question = (no: number, kind = 'cover') => ({
  no,
  kind,
  album: 'http://img/a.jpg',
  title: 'T',
  artist: 'A',
  description: '설명',
  options: ['보기1', '보기2', '보기3', '보기4'],
  remainingMs: 5000,
});

const flush = () =>
  act(async () => {
    for (let i = 0; i < 10; i++) {
      await Promise.resolve();
    }
  });
const tick = async (ms: number) => {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
  await flush();
};
const texts = (r: {findAll: TestRenderer.ReactTestInstance['findAll']}) =>
  r
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');
const bar = (r: TestRenderer.ReactTestRenderer) =>
  StyleSheet.flatten(
    r.root.findByProps({testID: 'quiz-timer-bar'}).props.style,
  );

const navigation = {replace: jest.fn()};
const mount = async (el: React.ReactElement) => {
  const qc = new QueryClient({defaultOptions: {queries: {retry: false}}});
  jest.spyOn(qc, 'invalidateQueries');
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={qc}>{el}</QueryClientProvider>,
    );
  });
  await tick(10); // let react-query's timer-batched notifications through
  return {r, qc};
};
const mountQuiz = () =>
  mount(<QuizScreen {...({navigation, route: {name: 'q'}} as any)} />);
const press = async (r: TestRenderer.ReactTestRenderer, label: string) => {
  const node = r.root.find(n => n.props.onPress && texts(n).includes(label));
  await act(async () => {
    node.props.onPress();
  });
  await flush();
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  (getQuizToday as jest.Mock).mockResolvedValue(today());
  (openQuizQuestion as jest.Mock).mockImplementation(async no => question(no));
  (answerQuizQuestion as jest.Mock).mockResolvedValue({
    correct: true,
    answer: 1,
    elapsedMs: 1000,
    remainingMs: 4000,
  });
});
afterEach(() => jest.useRealTimers());

describe('QuizScreen', () => {
  it('짧은 화면에서는 앨범을 줄이고, 그래도 넘치면 보기까지 스크롤된다', async () => {
    const window = Dimensions.get('window');
    const cover = (r: TestRenderer.ReactTestRenderer) =>
      StyleSheet.flatten(r.root.findByType(Image).props.style).height;
    act(() => Dimensions.set({window: {...window, width: 360, height: 640}}));
    const {r} = await mountQuiz();
    expect(cover(r)).toBe(96);
    expect(texts(r.root.findByType(ScrollView))).toContain('보기4');
    act(() => Dimensions.set({window: {...window, width: 390, height: 844}}));
    expect(cover(r)).toBe(200);
    act(() => Dimensions.set({window}));
  });

  it('resumes from opened + 1', async () => {
    (getQuizToday as jest.Mock).mockResolvedValue(today({opened: 2}));
    await mountQuiz();
    expect(openQuizQuestion).toHaveBeenCalledTimes(1);
    expect(openQuizQuestion).toHaveBeenCalledWith(3);
  });

  it('goes straight to the result when already finished', async () => {
    (getQuizToday as jest.Mock).mockResolvedValue(today({finished: true}));
    await mountQuiz();
    expect(navigation.replace).toHaveBeenCalledWith('_PlaygroundQuizResult');
    expect(openQuizQuestion).not.toHaveBeenCalled();
  });

  it('does not run the timer before the cover loads, then times out with -1', async () => {
    const {r} = await mountQuiz();
    await tick(3000);
    expect(answerQuizQuestion).not.toHaveBeenCalled();
    expect(bar(r)).toEqual(expect.objectContaining({width: '100%'}));
    await act(async () => r.root.findByType(Image).props.onLoad());
    await tick(5100);
    expect(answerQuizQuestion).toHaveBeenCalledTimes(1);
    expect(answerQuizQuestion).toHaveBeenCalledWith(1, -1);
    expect(texts(r.root)).toContain('시간 초과');
    await tick(800);
    expect(openQuizQuestion).toHaveBeenLastCalledWith(2);
  });

  it('starts the timer immediately for non-cover questions', async () => {
    (openQuizQuestion as jest.Mock).mockImplementation(async no =>
      question(no, 'desc'),
    );
    await mountQuiz();
    await tick(5100);
    expect(answerQuizQuestion).toHaveBeenCalledWith(1, -1);
  });

  it('renders the prompt and description for a desc question', async () => {
    (openQuizQuestion as jest.Mock).mockImplementation(async no =>
      question(no, 'desc'),
    );
    const {r} = await mountQuiz();
    expect(texts(r.root)).toContain('어떤 노래 설명일까?');
    expect(texts(r.root)).toContain('설명');
  });

  it('times out within remainingMs + 1.5s of the open even if the cover loads late', async () => {
    const {r} = await mountQuiz();
    await tick(4000);
    await act(async () => r.root.findByType(Image).props.onLoad());
    await tick(2400);
    expect(answerQuizQuestion).not.toHaveBeenCalled();
    await tick(200); // 6600ms after the open > 5000 + 1500
    expect(answerQuizQuestion).toHaveBeenCalledWith(1, -1);
  });

  it('answers on press, shows the result 0.8s, then opens the next', async () => {
    const {r} = await mountQuiz();
    await act(async () => r.root.findByType(Image).props.onLoad());
    expect(texts(r.root)).not.toContain('정답');
    await press(r, '보기3');
    expect(answerQuizQuestion).toHaveBeenCalledWith(1, 2);
    expect(texts(r.root)).toContain('정답');
    await tick(5100);
    expect(answerQuizQuestion).toHaveBeenCalledTimes(1); // timer stopped
    expect(openQuizQuestion).toHaveBeenLastCalledWith(2);
  });

  it('ignores a second press while an answer is in flight', async () => {
    const {r} = await mountQuiz();
    await act(async () => r.root.findByType(Image).props.onLoad());
    await press(r, '보기1');
    await press(r, '보기2');
    expect(answerQuizQuestion).toHaveBeenCalledTimes(1);
  });

  it('replaces to the result with marks after the fifth answer', async () => {
    const {r, qc} = await mountQuiz();
    for (let n = 1; n <= 5; n++) {
      await act(async () => r.root.findByType(Image).props.onLoad());
      await press(r, '보기2');
      await tick(800);
    }
    expect(openQuizQuestion).toHaveBeenCalledTimes(5);
    expect(qc.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['quizToday'],
    });
    expect(navigation.replace).toHaveBeenCalledWith('_PlaygroundQuizResult', {
      marks: [true, true, true, true, true],
    });
  });

  it('stops timers on unmount', async () => {
    const {r} = await mountQuiz();
    await act(async () => r.root.findByType(Image).props.onLoad());
    act(() => r.unmount());
    await tick(6000);
    expect(answerQuizQuestion).not.toHaveBeenCalled();
  });
});

describe('QuizScreen failures', () => {
  it('shows an error and retries when today fails', async () => {
    (getQuizToday as jest.Mock).mockRejectedValueOnce(new Error('x'));
    const {r} = await mountQuiz();
    expect(texts(r.root)).toContain('다시 시도');
    expect(openQuizQuestion).not.toHaveBeenCalled();
    await press(r, '다시 시도');
    expect(openQuizQuestion).toHaveBeenCalledWith(1);
    expect(texts(r.root)).not.toContain('다시 시도');
  });

  it('retries opening question 2 after it fails', async () => {
    const {r} = await mountQuiz();
    await act(async () => r.root.findByType(Image).props.onLoad());
    (openQuizQuestion as jest.Mock).mockRejectedValueOnce(new Error('x'));
    await press(r, '보기1');
    await tick(800);
    expect(texts(r.root)).toContain('다시 시도');
    await press(r, '다시 시도');
    expect(openQuizQuestion).toHaveBeenLastCalledWith(2);
    expect(texts(r.root)).toContain('2 / 5');
  });

  it('re-reads today on a 409 from open instead of showing the retry view', async () => {
    (openQuizQuestion as jest.Mock).mockRejectedValueOnce({
      response: {status: 409},
    });
    const {r} = await mountQuiz();
    expect(getQuizToday).toHaveBeenCalledTimes(2);
    expect(openQuizQuestion).toHaveBeenCalledTimes(2);
    expect(texts(r.root)).not.toContain('다시 시도');
    expect(texts(r.root)).toContain('1 / 5');
  });

  it('runs the timer for a cover with no album', async () => {
    (openQuizQuestion as jest.Mock).mockResolvedValue({
      ...question(1),
      album: '',
    });
    await mountQuiz();
    await tick(5100);
    expect(answerQuizQuestion).toHaveBeenCalledWith(1, -1);
  });

  it('runs the timer when the cover image fails to load', async () => {
    const {r} = await mountQuiz();
    await act(async () => r.root.findByType(Image).props.onError());
    await tick(5100);
    expect(answerQuizQuestion).toHaveBeenCalledWith(1, -1);
  });

  it('shows 연결 오류, counts no mark and drops marks on a failed answer', async () => {
    (answerQuizQuestion as jest.Mock).mockRejectedValueOnce(new Error('x'));
    const {r} = await mountQuiz();
    await act(async () => r.root.findByType(Image).props.onLoad());
    await press(r, '보기1');
    expect(texts(r.root)).toContain('연결 오류');
    await tick(800);
    expect(openQuizQuestion).toHaveBeenLastCalledWith(2);
    for (let n = 2; n <= 5; n++) {
      await act(async () => r.root.findByType(Image).props.onLoad());
      await press(r, '보기2');
      await tick(800);
    }
    expect(navigation.replace).toHaveBeenCalledWith(
      '_PlaygroundQuizResult',
      undefined,
    );
  });
});

const quizNav = {addListener: jest.fn(() => jest.fn())};

describe('QuizResultScreen', () => {
  beforeEach(() => {
    (getQuizToday as jest.Mock).mockResolvedValue(
      today({finished: true, correct: 4, rank: 2}),
    );
    (getQuizRanking as jest.Mock).mockResolvedValue({
      top: [
        {rank: 1, nickname: '일등', correct: 5, remainingMs: 20000},
        {rank: 2, nickname: '나', correct: 4, remainingMs: 15000},
      ],
      me: {rank: 2, nickname: '나', correct: 4, remainingMs: 15000},
    });
  });

  it('shows ranking and shares quizShareText', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({} as any);
    const marks = [true, true, false, true, true];
    const {r} = await mount(
      <QuizResultScreen
        {...({navigation: quizNav, route: {params: {marks}}} as any)}
      />,
    );
    expect(texts(r.root)).toContain('일등');
    expect(texts(r.root)).toContain('내 순위');
    await press(r, '공유');
    expect(share).toHaveBeenCalledWith({
      message: quizShareText('2026-12-15', marks, 3),
    });
  });

  it('hides share without marks', async () => {
    const {r} = await mount(
      <QuizResultScreen {...({navigation: quizNav, route: {}} as any)} />,
    );
    expect(texts(r.root)).toContain('일등');
    expect(texts(r.root)).not.toContain('공유');
  });
});
