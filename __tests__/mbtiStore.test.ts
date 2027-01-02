import AsyncStorage from '@react-native-async-storage/async-storage';
import useMbtiStore, {savedCode} from '../src/store/useMbtiStore';
import {Choice, seedsOf} from '../src/utils/mbti';

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      setItem: async (k: string, v: string) => {
        store.set(k, v);
      },
      getItem: async (k: string) => store.get(k) ?? null,
      removeItem: async (k: string) => {
        store.delete(k);
      },
    },
  };
});

const all0 = Array(12).fill(0) as Choice[];

it('답을 저장하면 코드를 돌려주고 기기에도 남긴다', async () => {
  expect(useMbtiStore.getState().save(all0)).toBe('EHNS');
  const result = {
    code: 'EHNS',
    percents: [100, 100, 100, 100],
    seeds: seedsOf(all0),
  };
  expect(result.seeds).toHaveLength(3);
  expect(useMbtiStore.getState()).toMatchObject(result);
  const saved = JSON.parse((await AsyncStorage.getItem('mbti'))!);
  expect(saved.state).toEqual(result);
});

it('savedCode는 없는 유형을 null로 본다', () => {
  expect(savedCode({code: 'XXXX'})).toBeNull();
  expect(savedCode({code: null})).toBeNull();
  expect(savedCode({code: 'ILOT'})).toBe('ILOT');
});
