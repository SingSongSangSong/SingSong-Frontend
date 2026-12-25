import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';

jest.mock('../src/api/song-api', () => ({
  getRcdRecommendationSearchLog: jest.fn(),
}));

import {getRcdRecommendationSearchLog} from '../src/api/song-api';
import {KeywordModule} from '../src/components/module/KeywordModule';
import {applyLang} from '../src/i18n';

const shown = async () => {
  const qc = new QueryClient();
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={qc}>
        <KeywordModule refreshing={false} />
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 20));
  });
  const all = JSON.stringify(r.toJSON());
  act(() => r.unmount());
  qc.clear();
  return all;
};

beforeEach(() =>
  (getRcdRecommendationSearchLog as jest.Mock).mockResolvedValue({
    data: {searchTexts: ['신나는 노래']},
  }),
);
afterEach(() => applyLang('ko'));

it('한국어 화면에는 다른 사람이 물어본 말을 보인다', async () => {
  expect(await shown()).toContain('신나는 노래');
});

it('다른 언어에서는 한국어 질문 대신 그 언어의 예시를 보인다', async () => {
  applyLang('en');
  const text = await shown();
  expect(text).toContain('Recommend songs like BANG BANG BANG by BIGBANG');
  expect(text).not.toMatch(/[가-힣]/);
});
