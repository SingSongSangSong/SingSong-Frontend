jest.mock('../src/api/game-api', () => ({
  getWorldcupThemes: jest.fn(),
  startWorldcup: jest.fn(),
  finishWorldcup: jest.fn(),
}));
jest.mock('../src/api/keep-api', () => ({
  postKeep: jest.fn(),
  getKeepV2: jest.fn(),
}));
jest.mock('../src/api/keepList-api', () => ({
  getKeepLists: jest.fn(() => Promise.resolve([])),
  getKeepListSongs: jest.fn(),
}));
jest.mock('../src/utils/reminder', () => ({onKeepChanged: jest.fn()}));
jest.mock('../src/utils', () => ({
  logButtonClick: jest.fn(),
  logPageView: jest.fn(),
}));

import React from 'react';
import {Share} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import WorldcupThemeScreen from '../src/screens/playground/WorldcupThemeScreen';
import WorldcupScreen from '../src/screens/playground/WorldcupScreen';
import WorldcupResultScreen from '../src/screens/playground/WorldcupResultScreen';
import {
  finishWorldcup,
  getWorldcupThemes,
  startWorldcup,
} from '../src/api/game-api';
import {getKeepV2, postKeep} from '../src/api/keep-api';
import useKeepV2Store from '../src/store/useKeepV2Store';
import {bracketState, worldcupShareText} from '../src/utils/game';
import {logButtonClick} from '../src/utils';

const entries = Array.from({length: 16}, (_, i) => ({
  key: `k${i}`,
  songId: i,
  title: `T${i}`,
  artist: `A${i}`,
  album: `http://img/${i}.jpg`,
  songNumber: 100 + i,
}));
const play = (theme = 'ballads') => ({
  playId: 7,
  theme,
  name: '발라드 월드컵',
  entries,
});
const finishRes = (over = {}) => ({
  winner: entries[0],
  winRate: 0.234,
  firstWin: false,
  top: [{...entries[0], wins: 3}],
  ...over,
});

const flush = () =>
  act(async () => {
    for (let i = 0; i < 10; i++) {
      await Promise.resolve();
    }
  });
const texts = (r: {findAll: TestRenderer.ReactTestInstance['findAll']}) =>
  r
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');
const navigation = {
  replace: jest.fn(),
  navigate: jest.fn(),
  goBack: jest.fn(),
  addListener: jest.fn(() => jest.fn()),
};
const mount = async (el: React.ReactElement) => {
  const qc = new QueryClient({defaultOptions: {queries: {retry: false}}});
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={qc}>{el}</QueryClientProvider>,
    );
  });
  // react-query batches notifications on a timer; let it fire
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 20));
  });
  await flush();
  return r;
};
const mountPlay = (theme = 'ballads') =>
  mount(
    <WorldcupScreen
      {...({navigation, route: {name: 'w', params: {theme}}} as any)}
    />,
  );
const pressText = async (r: TestRenderer.ReactTestRenderer, label: string) => {
  const node = r.root.find(n => n.props.onPress && texts(n).includes(label));
  await act(async () => {
    node.props.onPress();
  });
  await flush();
};
const pressId = async (r: TestRenderer.ReactTestRenderer, id: string) => {
  await act(async () => {
    r.root.findByProps({testID: id}).props.onPress();
  });
  await flush();
};

beforeEach(() => {
  jest.clearAllMocks();
  (startWorldcup as jest.Mock).mockResolvedValue(play());
  (finishWorldcup as jest.Mock).mockResolvedValue(finishRes());
  (postKeep as jest.Mock).mockResolvedValue({});
  (getKeepV2 as jest.Mock).mockResolvedValue({
    data: {songs: [{songNumber: 100}], lastCursor: 5},
  });
  jest.spyOn(Share, 'share').mockResolvedValue({} as any);
});

describe('WorldcupThemeScreen', () => {
  it('lists themes in server order and navigates with {theme}', async () => {
    (getWorldcupThemes as jest.Mock).mockResolvedValue([
      {key: 'artist', name: '가수 월드컵', cover: 'http://c/a.jpg'},
      {key: 'ballads', name: '발라드 월드컵', cover: 'http://c/b.jpg'},
    ]);
    const r = await mount(
      <WorldcupThemeScreen {...({navigation, route: {name: 't'}} as any)} />,
    );
    expect(texts(r.root)).toMatch(/가수 월드컵.*발라드 월드컵/);
    await pressText(r, '발라드 월드컵');
    expect(navigation.navigate).toHaveBeenCalledWith('_PlaygroundWorldcup', {
      theme: 'ballads',
    });
  });
});

describe('WorldcupScreen', () => {
  it('starts, shows round header and entries 0 and 1', async () => {
    const r = await mountPlay();
    expect(startWorldcup).toHaveBeenCalledWith('ballads');
    expect(logButtonClick).toHaveBeenCalledWith('worldcup_start');
    const t = texts(r.root);
    expect(t).toContain('16강 1/8');
    expect(t).toContain('T0');
    expect(t).toContain('T1');
  });

  it('sends the bracket winners after 15 left picks and replaces to result', async () => {
    const r = await mountPlay();
    const expected: number[] = [];
    for (let i = 0; i < 15; i++) {
      expected.push(bracketState(16, expected).pair![0]);
      await pressId(r, 'worldcup-left');
    }
    expect(finishWorldcup).toHaveBeenCalledTimes(1);
    expect(finishWorldcup).toHaveBeenCalledWith(7, expected);
    expect(logButtonClick).toHaveBeenCalledWith('worldcup_finish');
    expect(navigation.replace).toHaveBeenCalledWith(
      '_PlaygroundWorldcupResult',
      {
        result: finishRes(),
        theme: 'ballads',
        name: '발라드 월드컵',
      },
    );
  });

  it('records one winner for a fast double tap', async () => {
    const r = await mountPlay();
    await act(async () => {
      const left = r.root.findByProps({testID: 'worldcup-left'});
      left.props.onPress();
      left.props.onPress();
    });
    await flush();
    expect(texts(r.root)).toContain('16강 2/8');
  });

  it('shows error and retries start', async () => {
    (startWorldcup as jest.Mock).mockRejectedValueOnce(new Error('503'));
    const r = await mountPlay();
    expect(texts(r.root)).toContain('다시 시도');
    await pressText(r, '다시 시도');
    expect(startWorldcup).toHaveBeenCalledTimes(2);
    expect(texts(r.root)).toContain('16강 1/8');
  });

  it('retries finish with the same winners', async () => {
    (finishWorldcup as jest.Mock).mockRejectedValueOnce(new Error('x'));
    const r = await mountPlay();
    for (let i = 0; i < 15; i++) {
      await pressId(r, 'worldcup-left');
    }
    expect(navigation.replace).not.toHaveBeenCalled();
    await pressText(r, '다시 시도');
    expect(finishWorldcup).toHaveBeenCalledTimes(2);
    expect((finishWorldcup as jest.Mock).mock.calls[1]).toEqual(
      (finishWorldcup as jest.Mock).mock.calls[0],
    );
    expect(navigation.replace).toHaveBeenCalledTimes(1);
  });
});

describe('WorldcupScreen lost finish response', () => {
  it('leaves the bracket on a 409 instead of looping the retry view', async () => {
    (finishWorldcup as jest.Mock).mockRejectedValueOnce({
      response: {status: 409},
    });
    const r = await mountPlay();
    for (let i = 0; i < 15; i++) {
      await pressId(r, 'worldcup-left');
    }
    expect(navigation.goBack).toHaveBeenCalledTimes(1);
    expect(texts(r.root)).not.toContain('다시 시도');
    expect(navigation.replace).not.toHaveBeenCalled();
  });
});

describe('WorldcupResultScreen', () => {
  const mountResult = (over = {}, theme = 'ballads') =>
    mount(
      <WorldcupResultScreen
        {...({
          navigation,
          route: {
            name: 'r',
            params: {result: finishRes(over), theme, name: '발라드 월드컵'},
          },
        } as any)}
      />,
    );

  it('shows win rate, or first win', async () => {
    expect(texts((await mountResult()).root)).toContain('우승률 23%');
    expect(texts((await mountResult({firstWin: true})).root)).toContain(
      '첫 우승!',
    );
  });

  it('keeps the winner once and shows confirmation', async () => {
    const r = await mountResult();
    await pressText(r, '보관함에 담기');
    expect(postKeep).toHaveBeenCalledWith([entries[0].songId]);
    expect(logButtonClick).toHaveBeenCalledWith('worldcup_keep');
    expect(texts(r.root)).toContain('담았어요');
    await pressText(r, '담았어요');
    expect(postKeep).toHaveBeenCalledTimes(1);
  });

  it('refreshes the keep store after keeping', async () => {
    const r = await mountResult();
    await pressText(r, '보관함에 담기');
    expect(getKeepV2).toHaveBeenCalled();
    expect(useKeepV2Store.getState().keepList).toEqual([{songNumber: 100}]);
  });

  it('still shows 담았어요 when the keep-list refresh fails', async () => {
    (getKeepV2 as jest.Mock).mockRejectedValue(new Error('x'));
    const r = await mountResult();
    await pressText(r, '보관함에 담기');
    expect(texts(r.root)).toContain('담았어요');
    expect(texts(r.root)).not.toContain('담지 못했어요');
  });

  it('shows an error when keeping fails', async () => {
    (postKeep as jest.Mock).mockRejectedValue(new Error('x'));
    const r = await mountResult();
    await pressText(r, '보관함에 담기');
    expect(texts(r.root)).toContain('담지 못했어요');
  });

  it('shares text and survives Share failure', async () => {
    (Share.share as jest.Mock).mockRejectedValue(new Error('x'));
    const r = await mountResult({}, 'artist');
    await pressText(r, '공유');
    expect(Share.share).toHaveBeenCalledWith({
      message: worldcupShareText('발라드 월드컵', entries[0], true),
    });
    expect(logButtonClick).toHaveBeenCalledWith('worldcup_share');
  });

  it('plays again with the same theme', async () => {
    const r = await mountResult();
    await pressText(r, '다시 하기');
    expect(navigation.replace).toHaveBeenCalledWith('_PlaygroundWorldcup', {
      theme: 'ballads',
    });
  });
});
