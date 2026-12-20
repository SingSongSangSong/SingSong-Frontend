import React, {useState} from 'react';
import {View} from 'react-native';
import tw from 'twrnc';
import {useQuery} from '@tanstack/react-query';
import {
  addKeepListSongs,
  getKeepListRecommend,
} from '../../../api/keepList-api';
import queryClient from '../../../api/queryClient';
import {refreshKeepStore} from '../../../utils/keepActions';
import {showToast} from '../../../utils/toast';
import {ExploreSong} from '../../../types';
import {SectionHeader} from '../SectionHeader';
import {ExploreSongRow} from '../../item/ExploreSongRow';

const PAGE = 10;

type Props = {
  keepListId: number;
  onPressSong: (song: ExploreSong) => void;
};

const KeepListRecommend = ({keepListId, onPressSong}: Props) => {
  const {data: rec} = useQuery({
    queryKey: ['keepListRecommend', keepListId],
    queryFn: () => getKeepListRecommend(keepListId),
  });
  const data = rec?.songs;
  const [page, setPage] = useState(0);
  const [added, setAdded] = useState<number[]>([]);
  const add = async (songId: number) => {
    try {
      await addKeepListSongs(keepListId, [songId]);
    } catch {
      showToast('잠시 후 다시 시도해 주세요');
      return;
    }
    setAdded(a => [...a, songId]);
    // 담은 곡이 위쪽 보관함 목록에 바로 보이게 한다 (추천은 그대로 둬 카드가 사라지지 않는다)
    refreshKeepStore().catch(() => {});
    queryClient.invalidateQueries({queryKey: ['keepLists']});
  };
  if (!data?.length) {
    return null;
  }
  const cur = page % Math.ceil(data.length / PAGE); // 다시 불러와 곡이 줄어도 빈 쪽이 되지 않게
  return (
    <View style={tw`mt-6`}>
      <SectionHeader
        title="이 보관함에 어울리는 곡"
        actionLabel={data.length > PAGE ? '다른 곡 보기' : undefined}
        onPressAction={() =>
          setPage(p => (p + 1) % Math.ceil(data.length / PAGE))
        }
      />
      {data.slice(cur * PAGE, cur * PAGE + PAGE).map(item => (
        <ExploreSongRow
          key={item.songId}
          song={item}
          onPressSong={onPressSong}
          onAdd={() => add(item.songId)}
          added={added.includes(item.songId)}
        />
      ))}
    </View>
  );
};

export {KeepListRecommend};
