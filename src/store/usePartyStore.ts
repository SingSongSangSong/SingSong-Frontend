import {create} from 'zustand';
import {createJSONStorage, persist} from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {partyExpiresAt} from '../utils/party';

// 오늘 노래방에 같이 온 멤버. 룰렛·사다리·듀엣이 같이 쓴다. 다음 KST 06:00에 비워진다.
export const MAX_MEMBERS = 10;

interface PartyState {
  members: string[];
  savedAt: number;
  add: (name: string) => boolean;
  remove: (name: string) => void;
  expireIfStale: (now?: number) => void;
}

const usePartyStore = create<PartyState>()(
  persist(
    (set, get) => ({
      members: [],
      savedAt: 0,
      add: name => {
        const n = name.trim();
        const {members} = get();
        if (!n || members.includes(n) || members.length >= MAX_MEMBERS) {
          return false;
        }
        set({members: [...members, n], savedAt: Date.now()});
        return true;
      },
      remove: name =>
        set({
          members: get().members.filter(m => m !== name),
          savedAt: Date.now(),
        }),
      expireIfStale: (now = Date.now()) => {
        const {members, savedAt} = get();
        if (members.length && now >= partyExpiresAt(savedAt)) {
          set({members: []});
        }
      },
    }),
    {
      name: 'party-members',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: s => ({members: s.members, savedAt: s.savedAt}) as PartyState,
      onRehydrateStorage: () => state => state?.expireIfStale(),
    },
  ),
);

export default usePartyStore;
