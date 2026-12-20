import AsyncStorage from '@react-native-async-storage/async-storage';
import useKeepListsStore from '../src/store/useKeepListsStore';

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      setItem: async (k: string, v: string) => void store.set(k, v),
      getItem: async (k: string) => store.get(k) ?? null,
      removeItem: async (k: string) => void store.delete(k),
    },
  };
});

const saved = async () =>
  JSON.parse((await AsyncStorage.getItem('keep-lists')) ?? 'null')?.state;

test('마지막 고른 보관함은 앱을 껐다 켜도 남는다', async () => {
  useKeepListsStore.getState().setLastPicked([2, 3]);
  expect(await saved()).toEqual({lastPicked: [2, 3]}); // 목록·선택은 서버에서 다시 받는다
  const disk = (await AsyncStorage.getItem('keep-lists'))!;
  useKeepListsStore.setState({lastPicked: []}); // 앱을 새로 켠 것처럼 메모리를 비운다
  await AsyncStorage.setItem('keep-lists', disk); // 위 setState가 덮어쓴 저장본을 되돌린다
  await useKeepListsStore.persist.rehydrate();
  expect(useKeepListsStore.getState().lastPicked).toEqual([2, 3]);
});

test('로그아웃·다른 계정 로그인(reset)이면 지운다', async () => {
  useKeepListsStore.getState().setLastPicked([5]);
  useKeepListsStore.getState().reset();
  expect(await saved()).toEqual({lastPicked: []});
});
