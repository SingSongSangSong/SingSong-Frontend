jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: {show: jest.fn()},
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
jest.mock('../src/api/kono-api', () => ({
  getKonos: jest.fn(),
  getLocationConsent: jest.fn(),
  putLocationConsent: jest.fn(async () => {}),
  floatKonoSong: jest.fn(async () => {}),
  pickKonoSong: jest.fn(async () => {}),
}));
jest.mock('../src/utils/keepActions', () => ({addKeep: jest.fn()}));
let mockGuest = false;
jest.mock('../src/store/GuestStore', () => ({
  __esModule: true,
  default: () => ({getGuestState: async () => mockGuest}),
}));

import React from 'react';
import TestRenderer, {act, ReactTestRenderer} from 'react-test-renderer';
import {Alert, BackHandler, Modal, Switch} from 'react-native';
import {QueryClientProvider} from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Geolocation from '@react-native-community/geolocation';
import {check} from 'react-native-permissions';
import queryClient from '../src/api/queryClient';
import {
  floatKonoSong,
  getKonos,
  getLocationConsent,
  pickKonoSong,
  putLocationConsent,
} from '../src/api/kono-api';
import KonoSongSheet from '../src/components/message/KonoSongSheet';
import KonoSongList from '../src/components/kono/KonoSongList';
import KonoSongSettingRow from '../src/components/module/KonoSongSettingRow';
import useKonoSongStore from '../src/store/useKonoSongStore';
import {addKeep} from '../src/utils/keepActions';
import {kstDay} from '../src/utils/konoPrompt';
import {
  cancelKonoSong,
  dropKonoSongOffer,
  offerKonoSong,
} from '../src/utils/konoSong';

const mocked = (f: unknown) => f as jest.Mock;
const at = (m: number) => ({
  konoId: 7,
  name: '코인왕',
  lat: 37.5 + m / 111195, // 위도 1도 ≈ 111,195m
  lng: 127,
  coin: true,
  rated: false,
});
const offer = () => useKonoSongStore.getState().offer;
const byId = (r: ReactTestRenderer, id: string) =>
  r.root.findAll(n => n.props.testID === id && n.props.onPress)[0];

beforeEach(() => {
  jest.clearAllMocks();
  mockGuest = false;
  dropKonoSongOffer();
  mocked(check).mockResolvedValue('granted');
  mocked(AsyncStorage.getItem).mockResolvedValue(null);
  mocked(getLocationConsent).mockResolvedValue(false);
  mocked(getKonos).mockResolvedValue({konos: [at(40)], truncated: false});
  mocked(Geolocation.getCurrentPosition).mockImplementation(ok =>
    ok({coords: {latitude: 37.5, longitude: 127}}),
  );
});

describe('불렀어요 뒤에 묻기', () => {
  test('50m 안이면 묻는다', async () => {
    await offerKonoSong(3);
    expect(offer()).toEqual({songId: 3, kono: at(40), agreed: false});
  });

  test.each([
    ['50m 밖', () => mocked(getKonos).mockResolvedValue({konos: [at(60)]})],
    ['게스트', () => (mockGuest = true)],
    ['위치 권한 없음', () => mocked(check).mockResolvedValue('denied')],
    [
      '오늘은 묻지 않기',
      () => mocked(AsyncStorage.getItem).mockResolvedValue(kstDay(new Date())),
    ],
    [
      '서버가 안 됨',
      () => mocked(getLocationConsent).mockRejectedValue(new Error('x')),
    ],
  ])('%s: 묻지 않는다', async (_, given) => {
    given();
    await offerKonoSong(3);
    expect(offer()).toBeNull();
  });

  test('어제 묻지 않기로 했으면 오늘은 묻는다', async () => {
    mocked(AsyncStorage.getItem).mockResolvedValue('2020-01-01');
    await offerKonoSong(3);
    expect(offer()).not.toBeNull();
  });

  test('위치를 재는 동안 불렀어요를 취소하면 묻지 않는다', async () => {
    let found!: (p: object) => void;
    mocked(Geolocation.getCurrentPosition).mockImplementation(ok => {
      found = ok;
    });
    const asking = offerKonoSong(3);
    await new Promise<void>(r => setImmediate(r));
    cancelKonoSong(3);
    found({coords: {latitude: 37.5, longitude: 127}});
    await asking;
    expect(offer()).toBeNull();
  });
});

test('다른 곡의 불렀어요를 취소해도 방금 부른 곡은 묻는다', async () => {
  await offerKonoSong(3);
  cancelKonoSong(9);
  expect(offer()?.songId).toBe(3);
  cancelKonoSong(3);
  expect(offer()).toBeNull();
});

describe('묻는 창', () => {
  const open = (agreed: boolean) => {
    let r!: ReactTestRenderer;
    act(() => {
      r = TestRenderer.create(<KonoSongSheet />);
    });
    act(() =>
      useKonoSongStore.setState({offer: {songId: 3, kono: at(0), agreed}}),
    );
    return r;
  };

  test('처음에는 14세를 확인해야 동의하고 띄운다', async () => {
    const r = open(false);
    expect(byId(r, 'kono-song-float').props.disabled).toBe(true);
    act(() => byId(r, 'kono-song-age').props.onPress());
    expect(byId(r, 'kono-song-float').props.disabled).toBe(false);
    await act(async () => byId(r, 'kono-song-float').props.onPress());
    expect(putLocationConsent).toHaveBeenCalledWith(true);
    expect(floatKonoSong).toHaveBeenCalledWith(7, 3, true);
    expect(offer()).toBeNull();
    act(() => r.unmount());
  });

  test('다른 창과 겹쳐도 되게 Modal을 쓰지 않고, 뒤로 가기로 닫는다', () => {
    let back!: Parameters<typeof BackHandler.addEventListener>[1];
    const add = jest
      .spyOn(BackHandler, 'addEventListener')
      .mockImplementation((_, f) => {
        back = f;
        return {remove: jest.fn()};
      });
    const r = open(true);
    expect(r.root.findAllByType(Modal)).toHaveLength(0);
    act(() => {
      expect(back({} as any)).toBe(true);
    });
    expect(offer()).toBeNull();
    expect(byId(r, 'kono-song-float')).toBeUndefined();
    act(() => r.unmount());
    add.mockRestore();
  });

  test('동의한 뒤에는 바로 띄운다', async () => {
    const r = open(true);
    expect(byId(r, 'kono-song-age')).toBeUndefined();
    await act(async () => byId(r, 'kono-song-float').props.onPress());
    expect(putLocationConsent).not.toHaveBeenCalled();
    expect(floatKonoSong).toHaveBeenCalledWith(7, 3, true);
    act(() => r.unmount());
  });

  test('닫거나 오늘은 묻지 않기를 누르면 아무것도 보내지 않는다', async () => {
    const r = open(false);
    act(() => byId(r, 'kono-song-backdrop').props.onPress());
    expect(offer()).toBeNull();
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    act(() =>
      useKonoSongStore.setState({
        offer: {songId: 3, kono: at(0), agreed: false},
      }),
    );
    await act(async () => byId(r, 'kono-song-snooze').props.onPress());
    expect(offer()).toBeNull();
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      'konoSongSnooze',
      kstDay(new Date()),
    );
    expect(putLocationConsent).not.toHaveBeenCalled();
    expect(floatKonoSong).not.toHaveBeenCalled();
    act(() => r.unmount());
  });
});

describe('코노 카드의 노래', () => {
  const song = (songId: number, mine: boolean) => ({
    songId,
    songNumber: 100 + songId,
    songName: `곡${songId}`,
    artistName: '가수',
    mine,
  });
  const list = () => {
    let r!: ReactTestRenderer;
    act(() => {
      r = TestRenderer.create(
        <KonoSongList konoId={7} songs={[song(1, true), song(2, false)]} />,
      );
    });
    return r;
  };

  test('나도 부를래는 담고 나서 알린다', async () => {
    mocked(addKeep).mockResolvedValue(true);
    const r = list();
    await act(async () => byId(r, 'kono-song-2').props.onPress());
    expect(addKeep).toHaveBeenCalledWith(2);
    expect(pickKonoSong).toHaveBeenCalledWith(7, 2);
    expect(byId(r, 'kono-song-2').props.disabled).toBe(true);
    act(() => r.unmount());
  });

  test('보관함 고르기를 취소하면 알리지 않는다', async () => {
    mocked(addKeep).mockResolvedValue(null);
    const r = list();
    await act(async () => byId(r, 'kono-song-2').props.onPress());
    expect(pickKonoSong).not.toHaveBeenCalled();
    expect(byId(r, 'kono-song-2').props.disabled).toBe(false);
    act(() => r.unmount());
  });

  test('내 노래는 내리기', async () => {
    const r = list();
    await act(async () => byId(r, 'kono-song-1').props.onPress());
    expect(floatKonoSong).toHaveBeenCalledWith(7, 1, false);
    expect(addKeep).not.toHaveBeenCalled();
    act(() => r.unmount());
  });
});

describe('설정 스위치', () => {
  const row = async (isGuest: boolean) => {
    queryClient.clear();
    let r!: ReactTestRenderer;
    await act(async () => {
      r = TestRenderer.create(
        <QueryClientProvider client={queryClient}>
          <KonoSongSettingRow isGuest={isGuest} />
        </QueryClientProvider>,
      );
    });
    await act(async () => new Promise<void>(done => setTimeout(done, 20)));
    return r;
  };
  afterEach(() => queryClient.clear());

  test('동의한 회원에게만 보인다', async () => {
    let r = await row(false);
    expect(r.root.findAllByType(Switch)).toHaveLength(0);
    act(() => r.unmount());
    mocked(getLocationConsent).mockClear();
    r = await row(true);
    expect(getLocationConsent).not.toHaveBeenCalled();
    act(() => r.unmount());
  });

  test('끄면 한 번 더 묻고 철회한다', async () => {
    mocked(getLocationConsent).mockResolvedValue(true);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const r = await row(false);
    act(() => r.root.findByType(Switch).props.onValueChange(false));
    expect(putLocationConsent).not.toHaveBeenCalled();
    await act(async () => alert.mock.calls[0][2]![1].onPress!());
    expect(putLocationConsent).toHaveBeenCalledWith(false);
    await act(async () => new Promise<void>(done => setTimeout(done, 20)));
    expect(r.root.findAllByType(Switch)).toHaveLength(0);
    act(() => r.unmount());
  });
});
