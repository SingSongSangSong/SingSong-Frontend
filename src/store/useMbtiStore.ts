import {create} from 'zustand';
import {createJSONStorage, persist} from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Choice,
  MbtiCode,
  codeOf,
  isCode,
  percentsOf,
  seedsOf,
} from '../utils/mbti';

interface MbtiState {
  code: MbtiCode | null;
  percents: [number, number, number, number] | null;
  seeds: number[];
  save: (answers: Choice[]) => MbtiCode;
}

const useMbtiStore = create<MbtiState>()(
  persist(
    set => ({
      code: null,
      percents: null,
      seeds: [],
      save: answers => {
        const code = codeOf(answers);
        set({code, percents: percentsOf(answers), seeds: seedsOf(answers)});
        return code;
      },
    }),
    {name: 'mbti', storage: createJSONStorage(() => AsyncStorage)},
  ),
);

// 기기에 남은 값은 옛 버전이 쓴 것일 수 있다
export const savedCode = ({code}: Pick<MbtiState, 'code'>): MbtiCode | null =>
  isCode(code) ? code : null;

export default useMbtiStore;
