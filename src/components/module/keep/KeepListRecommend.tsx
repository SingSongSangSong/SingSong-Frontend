import React, {useState} from 'react';
import {FlatList, View} from 'react-native';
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
import {SingNowCard} from '../../card/SingNowCard';

type Props = {
  keepListId: number;
  onPressSong: (song: ExploreSong) => void;
};

const KeepListRecommend = ({keepListId, onPressSong}: Props) => {
  const {data} = useQuery({
    queryKey: ['keepListRecommend', keepListId],
    queryFn: () => getKeepListRecommend(keepListId),
  });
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
  return (
    <View style={tw`mt-6`}>
      <SectionHeader title="이 보관함에 어울리는 곡" />
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        style={tw`flex-grow-0`}
        contentContainerStyle={tw`px-4 items-start`}
        data={data}
        keyExtractor={s => String(s.songId)}
        renderItem={({item}) => (
          <SingNowCard
            item={{...item, reason: item.reasons?.[0], kept: item.isKeep}}
            onPress={() => onPressSong(item)}
            onAdd={() => add(item.songId)}
            added={added.includes(item.songId) || item.isKeep}
          />
        )}
      />
    </View>
  );
};

export {KeepListRecommend};
