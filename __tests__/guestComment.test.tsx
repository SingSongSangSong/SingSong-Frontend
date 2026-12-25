import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {TextInput} from 'react-native';
import {CommentKeyboard} from '../src/components/comment/CommentKeyboard';
import {navigateToLogin} from '../src/navigations/rootNavigation';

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
jest.mock('../src/navigations/rootNavigation', () => ({
  navigateToLogin: jest.fn(),
}));
jest.mock('../src/store/TokenStore', () => () => ({
  removeSecureValue: jest.fn(),
}));
jest.mock('../src/assets/svg/send.svg', () => () => null);

const text = (r: TestRenderer.ReactTestRenderer) => JSON.stringify(r.toJSON());

const render = async (isGuest: string, label = '댓글') => {
  mockStorage.isGuest = isGuest;
  let r: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <CommentKeyboard onSendPress={jest.fn()} text={label} />,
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
  const r = await render('true', '답글');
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
    r = TestRenderer.create(
      <CommentKeyboard onSendPress={jest.fn()} text="댓글" />,
    );
  });
  expect(r!.toJSON()).toBeNull();
});

it('tapping the prompt goes to login and clears guest state', async () => {
  const r = await render('true');
  const prompt = r.root.findByProps({accessibilityRole: 'button'});
  await act(async () => {
    await prompt.props.onPress();
  });
  expect(navigateToLogin).toHaveBeenCalled();
  expect(mockStorage.isGuest).toBe('false');
});
