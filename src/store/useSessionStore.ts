import {create} from 'zustand';

// 로그인 창이 화면 위에 떴다 닫혀도 밑의 화면이 게스트 여부를 다시 알게 한다.
const useSessionStore = create<{isGuest: boolean | null}>(() => ({
  isGuest: null,
}));

export default useSessionStore;
