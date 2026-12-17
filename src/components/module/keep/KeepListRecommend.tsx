import React from 'react';
import {FlatList, View} from 'react-native';
import tw from 'twrnc';
import {useQuery} from '@tanstack/react-query';
import {getKeepListRecommend} from '../../../api/keepList-api';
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
          />
        )}
      />
    </View>
  );
};

export {KeepListRecommend};
