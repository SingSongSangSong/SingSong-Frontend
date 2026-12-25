jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: require('react-native').View,
}));
let mockGuest: boolean | null = false;
jest.mock('../src/hooks/useGuestLogin', () => ({
  __esModule: true,
  default: () => ({isGuest: mockGuest, goLogin: jest.fn()}),
}));
jest.mock('../src/api/keepList-api', () => ({}));
jest.mock('../src/navigations/rootNavigation', () => ({
  navigateToKonoMap: jest.fn(),
}));
jest.mock('../src/components/module/keep/UnknownChip', () => ({
  UnknownChip: () => null,
}));
import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import KeepListNameSheet from '../src/components/message/KeepListNameSheet';
import {KeepListChips} from '../src/components/module/keep/KeepListChips';

jest.setTimeout(30000);

const render = async (el: React.ReactElement) => {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(el);
  });
  return r;
};
const text = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');

const sheet = (onSubmit = jest.fn()) =>
  render(
    <KeepListNameSheet
      visible
      title="새 보관함"
      showPublic
      onSubmit={onSubmit}
      onClose={jest.fn()}
    />,
  );

beforeEach(() => {
  mockGuest = false;
});

it('switch off submits isPublic false', async () => {
  const onSubmit = jest.fn();
  const r = await sheet(onSubmit);
  expect(text(r)).toContain('공개하면 닉네임과 함께 다른 사람에게 보여요');
  await act(async () => {
    r.root.findByProps({testID: 'keep-name-input'}).props.onChangeText('회식');
  });
  await act(async () => {
    r.root
      .findByProps({testID: 'keep-public-switch'})
      .props.onValueChange(false);
  });
  await act(async () => {
    r.root.findByProps({testID: 'keep-name-submit'}).props.onPress();
  });
  expect(onSubmit).toHaveBeenCalledWith('회식', false);
});

it('default is public', async () => {
  const onSubmit = jest.fn();
  const r = await sheet(onSubmit);
  await act(async () => {
    r.root.findByProps({testID: 'keep-name-input'}).props.onChangeText('회식');
  });
  await act(async () => {
    r.root.findByProps({testID: 'keep-name-submit'}).props.onPress();
  });
  expect(onSubmit).toHaveBeenCalledWith('회식', true);
});

afterEach(() => {
  mockGuest = false;
});

it('non-guest sees the 3-song hint under the switch', async () => {
  const r = await sheet();
  expect(text(r)).toContain('곡이 3개 이상이면 둘러보기에 보여요');
});

it('isGuest=null (loading) offers nothing', async () => {
  mockGuest = null;
  const r = await sheet();
  expect(r.root.findAllByProps({testID: 'keep-public-switch'})).toHaveLength(0);
  expect(text(r)).not.toContain('로그인하면 공개할 수 있어요');
  expect(text(r)).not.toContain('곡이 3개 이상이면');
});

it('guest has no switch, only the login hint', async () => {
  mockGuest = true;
  const r = await sheet();
  expect(r.root.findAllByProps({testID: 'keep-public-switch'})).toHaveLength(0);
  expect(text(r)).toContain('로그인하면 공개할 수 있어요');
});

it('chip shows a 공개 badge only for public lists', async () => {
  const l = (id: number, isPublic: boolean) => ({
    keepListId: id,
    name: `l${id}`,
    songCount: 0,
    covers: [],
    isDefault: false,
    isPublic,
  });
  const r = await render(
    <KeepListChips
      lists={[l(1, true), l(2, false)]}
      selectedId={1}
      onSelect={jest.fn()}
      onCreate={jest.fn()}
      onLongPress={jest.fn()}
      onMore={jest.fn()}
      onUnknown={jest.fn()}
    />,
  );
  expect(
    r.root.findAll(
      n =>
        n.props.testID === 'keeplist-public-badge' &&
        typeof n.type === 'string',
    ),
  ).toHaveLength(1);
});

it.each([true, null])('isGuest=%s never submits a public list', async guest => {
  mockGuest = guest;
  const onSubmit = jest.fn();
  const r = await sheet(onSubmit);
  await act(async () => {
    r.root.findByProps({testID: 'keep-name-input'}).props.onChangeText('회식');
  });
  await act(async () => {
    r.root.findByProps({testID: 'keep-name-submit'}).props.onPress();
  });
  expect(onSubmit).toHaveBeenCalledWith('회식', false);
});
