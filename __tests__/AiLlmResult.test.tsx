import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {ResultMessage} from '../src/components/message/ResultMessage';

const render = (el: React.ReactElement) => {
  let r: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(el);
  });
  return r!;
};

it('shows the message', () => {
  const r = render(
    <ResultMessage message="고음 자신 있음 기준으로 골랐어요" />,
  );
  expect(JSON.stringify(r.toJSON())).toContain(
    '고음 자신 있음 기준으로 골랐어요',
  );
});

it('empty message hides banner', () => {
  [undefined, '', '   '].forEach(m =>
    expect(render(<ResultMessage message={m} />).toJSON()).toBeNull(),
  );
});
