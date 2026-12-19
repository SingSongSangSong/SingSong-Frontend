import {create} from 'zustand';

// 오늘 노래방에 같이 온 멤버. 룰렛·사다리·듀엣이 같이 쓴다.
// shortcut: 앱을 끄면 비워짐(저장 안 함), 다시 넣는 게 귀찮다는 말이 나오면 AsyncStorage persist
export const MAX_MEMBERS = 10;

interface PartyState {
  members: string[];
  add: (name: string) => boolean;
  remove: (name: string) => void;
}

const usePartyStore = create<PartyState>((set, get) => ({
  members: [],
  add: name => {
    const n = name.trim();
    const {members} = get();
    if (!n || members.includes(n) || members.length >= MAX_MEMBERS) {
      return false;
    }
    set({members: [...members, n]});
    return true;
  },
  remove: name => set({members: get().members.filter(m => m !== name)}),
}));

export default usePartyStore;
