import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {Text} from 'react-native';
import {aiPickMessage} from '../src/utils/aiPickMessage';
import {AiResultHeader} from '../src/components/module/ai/AiResultHeader';
import {Song} from '../src/types';
import {designatedColor} from '../src/constants';
import * as amplitude from '@amplitude/analytics-react-native';
import {putAiFeedback} from '../src/api/song-api';

const fs = require('fs');

jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));
jest.mock('../src/api/song-api', () => ({
  putAiFeedback: jest.fn(() => Promise.resolve()),
}));

const svg = () => {
  const {View: V} = require('react-native');
  return (p: object) => <V {...p} />;
};
jest.mock('../src/assets/svg/singsong.svg', () => svg());
jest.mock('../src/assets/svg/sangsong.svg', () => svg());
jest.mock('../src/assets/svg/whiteLogo.svg', () => svg());
jest.mock('../src/assets/svg/keepIcon.svg', () => svg());
jest.mock('../src/assets/svg/keepFilledIcon.svg', () => svg());
jest.mock('../src/assets/svg/filledLike.svg', () => svg());
jest.mock('../src/assets/svg/filledDislike.svg', () => svg());

const song = (over: Partial<Song> = {}): Song => ({
  songId: 1,
  songName: '거리에서',
  singerName: '성시경',
  songNumber: 16503,
  album: '',
  isMr: false,
  reasons: ['발라드', '비 오는 날'],
  ...over,
});
const three = [
  song(),
  song({songId: 2, songName: '비가 내리는 날에는'}),
  song({songId: 3, songName: '신청곡'}),
];

const render = (
  props: Partial<React.ComponentProps<typeof AiResultHeader>> = {},
) => {
  const p = {
    query: '비 오는 날 부르기 좋은 잔잔한 발라드',
    songs: three,
    message: '',
    character: 'sangsong',
    onPressSong: jest.fn(),
    onKeepAddPress: jest.fn(),
    onKeepRemovePress: jest.fn(),
    ...props,
  };
  let r: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(<AiResultHeader {...p} />);
  });
  return {r: r!, p, text: JSON.stringify(r!.toJSON())};
};

describe('aiPickMessage', () => {
  it('names the query and count', () => {
    expect(aiPickMessage('비 오는 날 발라드', 20, '')).toEqual([
      '‘비 오는 날 발라드’에 맞는 노래 20곡을 골랐어요.',
    ]);
  });
  it('adds the server message as a second line', () => {
    const lines = aiPickMessage('x', 3, '고음 자신 있음 기준으로 골랐어요');
    expect(lines).toHaveLength(2);
    expect(lines[1]).toBe('고음 자신 있음 기준으로 골랐어요');
  });
  it('says nothing was found for zero songs', () => {
    expect(aiPickMessage('x', 0, '검색 결과가 없습니다.')).toEqual([
      '맞는 노래를 찾지 못했어요.',
    ]);
  });
  it('works without a query', () => {
    expect(aiPickMessage(undefined, 5)).toEqual(['맞는 노래 5곡을 골랐어요.']);
  });
  it('drops the no-results server message', () => {
    expect(aiPickMessage('x', 2, '검색 결과가 없습니다.')).toHaveLength(1);
  });
});

describe('AiResultHeader', () => {
  it('shows query, top pick and the list title', () => {
    const {text} = render();
    for (const s of [
      '비 오는 날 부르기 좋은 잔잔한 발라드',
      '생송이의 1순위',
      '거리에서',
      '16503',
      '비 오는 날',
      '이런 곡도 어때요',
    ]) {
      expect(text).toContain(s);
    }
  });
  it('no songs: no top pick, says not found', () => {
    const {text} = render({songs: []});
    expect(text).not.toContain('1순위');
    expect(text).not.toContain('이런 곡도 어때요');
    expect(text).toContain('찾지 못했어요');
  });
  it('one song: top pick but no list title', () => {
    const {text} = render({songs: [song()]});
    expect(text).toContain('1순위');
    expect(text).not.toContain('이런 곡도 어때요');
  });
  it('no query: hides my bubble, keeps the reply', () => {
    const {r, text} = render({query: undefined});
    expect(r.root.findAllByProps({testID: 'my-bubble'})).toHaveLength(0);
    expect(text).toContain('3곡을 골랐어요');
  });
  it('long query wraps instead of truncating', () => {
    const long = '가'.repeat(120);
    const {r} = render({query: long});
    const t = r.root.findAllByType(Text).find(n => n.props.children === long);
    expect(t).toBeDefined();
    expect(t!.props.numberOfLines).toBeUndefined();
  });
  it('tapping the card opens the top song; the star keeps it', async () => {
    const {r, p} = render();
    act(() => r.root.findByProps({testID: 'top-pick'}).props.onPress());
    expect(p.onPressSong).toHaveBeenCalledWith(three[0]);
    await act(async () =>
      r.root.findByProps({testID: 'top-pick-keep'}).props.onPress(),
    );
    expect(p.onKeepAddPress).toHaveBeenCalledWith(1);
  });
  it('singsong character title', () => {
    expect(render({character: 'singsong'}).text).toContain('싱송이의 1순위');
  });
});

describe('AiResultHeader feedback', () => {
  const put = putAiFeedback as jest.Mock;
  const track = amplitude.track as jest.Mock;
  beforeEach(() => {
    put.mockClear();
    track.mockClear();
  });
  const press = (r: TestRenderer.ReactTestRenderer, testID: string) =>
    act(async () => {
      r.root.findByProps({testID}).props.onPress();
    });
  const textOf = (r: TestRenderer.ReactTestRenderer) =>
    JSON.stringify(r.toJSON());

  it('is hidden without a log id, and when nothing was found', () => {
    for (const {r} of [render(), render({logId: 77, songs: []})]) {
      expect(r.root.findAllByProps({testID: 'ai-feedback-good'})).toHaveLength(
        0,
      );
    }
  });

  it('saves the tap, says thanks, and lets them change it', async () => {
    const {r, text} = render({logId: 77});
    expect(text).toContain('이 추천 어땠어요?');

    await press(r, 'ai-feedback-good');
    expect(put.mock.calls).toEqual([[77, true]]);
    expect(track.mock.calls).toEqual([['ai_result_feedback', {good: true}]]);
    expect(textOf(r)).toContain('알려줘서 고마워요');
    expect(textOf(r)).not.toContain('이 추천 어땠어요?');
    const selected = (testID: string) =>
      r.root.findByProps({testID}).props.accessibilityState.selected;
    expect([selected('ai-feedback-good'), selected('ai-feedback-bad')]).toEqual(
      [true, false],
    );

    await press(r, 'ai-feedback-bad');
    await press(r, 'ai-feedback-bad'); // the same answer again sends nothing
    expect(put.mock.calls).toEqual([
      [77, true],
      [77, false],
    ]);
    expect([selected('ai-feedback-good'), selected('ai-feedback-bad')]).toEqual(
      [false, true],
    );
  });

  // 밝은 화면에서 누른 👎가 안 누른 쪽보다 흐리게 보이던 것: 두 쪽 모두 테마 색을 받는다
  it('the chosen side is accent, the other muted, in theme colours', async () => {
    const {r} = render({logId: 77});
    const colour = (testID: string) =>
      r.root
        .findByProps({testID})
        .findAll(n => typeof n.props.color === 'string')[0].props.color;
    await press(r, 'ai-feedback-bad');
    expect(colour('ai-feedback-bad')).toBe(designatedColor.ACCENT);
    expect(colour('ai-feedback-good')).toBe(designatedColor.TEXT_MUTED);
    for (const f of ['filledLike', 'filledDislike']) {
      const svgText = fs.readFileSync(`src/assets/svg/${f}.svg`, 'utf8');
      expect(svgText).toContain('fill="currentColor"');
      expect(svgText).not.toMatch(/fill="#[0-9A-Fa-f]{6}"/);
    }
  });

  it('a failed save stays quiet', async () => {
    put.mockRejectedValueOnce(new Error('offline'));
    const {r} = render({logId: 77});
    await press(r, 'ai-feedback-bad');
    expect(textOf(r)).toContain('알려줘서 고마워요');
  });
});
