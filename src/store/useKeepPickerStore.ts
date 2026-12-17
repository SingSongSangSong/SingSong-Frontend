import {create} from 'zustand';

type Request = {songId: number; mode: 'add' | 'remove'};

interface KeepPickerState {
  request: Request | null;
  open: (req: Request) => Promise<boolean | null>;
  finish: (result: boolean | null) => void;
}

let resolver: ((result: boolean | null) => void) | null = null;

const useKeepPickerStore = create<KeepPickerState>(set => ({
  request: null,
  open: req =>
    new Promise(resolve => {
      resolver?.(null); // 이미 열려 있으면 앞 요청은 취소로 끝낸다
      resolver = resolve;
      set({request: req});
    }),
  finish: result => {
    const r = resolver;
    resolver = null;
    set({request: null});
    r?.(result);
  },
}));

export default useKeepPickerStore;
