import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {Text} from 'react-native';
import AiLimitSheet from '../src/components/ads/AiLimitSheet';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));

const SERVER_MSG = '오늘 AI 추천 5번을 다 썼어요';

const render = (canWatchAd: boolean) => {
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(
      <AiLimitSheet
        visible
        canWatchAd={canWatchAd}
        message={SERVER_MSG}
        onWatch={() => {}}
        onClose={() => {}}
      />,
    );
  });
  const texts = r.root.findAllByType(Text).map(t => t.props.children);
  const hasWatch = r.root.findAllByProps({testID: 'ai-limit-watch'}).length > 0;
  return {texts, hasWatch};
};

describe('AiLimitSheet', () => {
  it('보너스를 다 쓰면 서버 메시지 대신 내일 다시를 보이고 버튼이 없다', () => {
    const {texts, hasWatch} = render(false);
    expect(texts).toContain('내일 다시 써 주세요');
    expect(texts).not.toContain(SERVER_MSG);
    expect(hasWatch).toBe(false);
  });

  it('광고를 볼 수 있으면 서버 메시지와 버튼을 보인다', () => {
    const {texts, hasWatch} = render(true);
    expect(texts).toContain(SERVER_MSG);
    expect(hasWatch).toBe(true);
  });
});
