import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {TextInput} from 'react-native';
import {CommentKeyboard} from '../src/components/comment/CommentKeyboard';
import useSessionStore from '../src/store/useSessionStore';
import {requireLogin} from '../src/utils/requireLogin';

const mockStorage: Record<string, string> = {};
jest.mock('../src/api/member-api', () => ({putMarketingConsent: jest.fn()}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async (k: string) => mockStorage[k] ?? null,
    setItem: async (k: string, v: string) => {
      mockStorage[k] = v;
    },
    removeItem: async (k: string) => {
      delete mockStorage[k];
    },
  },
}));
jest.mock('../src/assets/svg/send.svg', () => () => null);

const text = (r: TestRenderer.ReactTestRenderer) => JSON.stringify(r.toJSON());

const render = async (isGuest: string, reply = false) => {
  mockStorage.isGuest = isGuest;
  let r: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <CommentKeyboard onSendPress={jest.fn()} reply={reply} />,
    );
  });
  return r!;
};

it('guest sees a login prompt instead of the input', async () => {
  const r = await render('true');
  expect(text(r)).toContain('로그인하고 댓글 남기기');
  expect(r.root.findAllByType(TextInput)).toHaveLength(0);
});

it('guest prompt names a reply as 답글', async () => {
  const r = await render('true', true);
  expect(text(r)).toContain('로그인하고 답글 남기기');
});

it('member sees the input', async () => {
  const r = await render('false');
  expect(r.root.findAllByType(TextInput)).toHaveLength(1);
  expect(text(r)).not.toContain('로그인하고 댓글 남기기');
});

it('renders nothing before the guest state is read', () => {
  mockStorage.isGuest = 'false';
  let r: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(<CommentKeyboard onSendPress={jest.fn()} />);
  });
  expect(r!.toJSON()).toBeNull();
});

it('눌러 로그인하면 그 자리에 입력창이 나온다', async () => {
  const r = await render('true');
  const prompt = r.root.findByProps({accessibilityRole: 'button'});
  await act(async () => {
    await prompt.props.onPress();
    useSessionStore.setState({isGuest: false}); // 로그인 창이 하는 일
  });
  expect(requireLogin).toHaveBeenCalledWith('comment');
  expect(r.root.findAllByType(TextInput)).toHaveLength(1);
});
