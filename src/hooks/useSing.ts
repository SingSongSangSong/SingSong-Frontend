import {useEffect, useState} from 'react';
import queryClient from '../api/queryClient';
import {deleteSing, postSing} from '../api/explore-api';
import {showToast} from '../utils/toast';

// 불렀어요: 먼저 바꾸고 서버에 보낸다. 실패하면 되돌린다.
const useSing = (songId: number, initial: boolean) => {
  const [sung, setSung] = useState(initial);
  useEffect(() => setSung(initial), [initial]); // 곡 정보가 늦게 도착해도 맞춘다

  const toggle = async () => {
    const next = !sung;
    setSung(next);
    try {
      await (next ? postSing(songId) : deleteSing(songId));
      queryClient.invalidateQueries({queryKey: ['explore']});
    } catch (e) {
      setSung(!next);
      showToast('잠시 후 다시 시도해 주세요');
    }
  };

  return {sung, toggle};
};

export default useSing;
