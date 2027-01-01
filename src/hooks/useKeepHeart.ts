import {useEffect, useRef, useState} from 'react';

// 담기 결과: 담겨 있는지. null이면 로그인 창·보관함 고르기를 닫았거나 실패해서 그대로다.
export type KeepResult = Promise<boolean | null>;

// 하트: 먼저 바꾸고 결과에 맞춘다. 결과를 기다리는 동안의 탭은 무시한다.
const useKeepHeart = (
  isKeep: boolean,
  add: () => KeepResult,
  remove: () => KeepResult,
) => {
  const [kept, setKept] = useState(isKeep);
  const pending = useRef(false);
  useEffect(() => setKept(isKeep), [isKeep]); // 로그인하면 목록이 회원 것으로 바뀐다

  const toggle = async () => {
    if (pending.current) {
      return;
    }
    pending.current = true;
    setKept(!kept);
    try {
      setKept((await (kept ? remove() : add())) ?? kept);
    } catch {
      setKept(kept);
    } finally {
      pending.current = false;
    }
  };

  return {kept, toggle};
};

export default useKeepHeart;
