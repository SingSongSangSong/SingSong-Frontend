jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {applyLang} from '../src/i18n';
import {LanguageSheet} from '../src/components/message/LanguageSheet';
import {useLangStore} from '../src/store/useLangStore';

afterEach(() => {
  applyLang('ko');
  useLangStore.setState({lang: 'ko'});
});

test('다섯 언어를 그 언어 이름으로 보이고, 고르면 닫히고 바뀐다', async () => {
  const onClose = jest.fn();
  let r: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(<LanguageSheet visible onClose={onClose} />);
  });
  const row = (label: string) =>
    r.root.find(
      n =>
        n.props.accessibilityLabel === label &&
        typeof n.props.onPress === 'function',
    );
  ['한국어', 'English', 'Tiếng Việt', 'ภาษาไทย', 'Bahasa Indonesia'].forEach(
    label => expect(row(label)).toBeTruthy(),
  );
  expect(row('한국어').props.accessibilityState).toEqual({selected: true});
  await act(async () => row('ภาษาไทย').props.onPress());
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(useLangStore.getState().lang).toBe('th');
  act(() => r.unmount());
});
