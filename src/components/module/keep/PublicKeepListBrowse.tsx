import React, {useState} from 'react';
import {
  FlatList,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import SegmentedControl from '../../button/SegmentedControl';
import tw from 'twrnc';
import {useInfiniteQuery} from '@tanstack/react-query';
import {designatedColor} from '../../../constants';
import {getPublicKeepLists} from '../../../api/keepList-api';
import {PublicKeepListCard} from '../../card/PublicKeepListCard';
import CustomText from '../../text/CustomText';
import {msg, t} from '../../../i18n';

type Sort = 'similar' | 'popular';
const SORTS = [
  ['similar', msg('나와 비슷한 순')],
  ['popular', msg('인기순')],
] as const satisfies readonly (readonly [Sort, string])[];

const PublicKeepListBrowse = ({onPress}: {onPress: (id: number) => void}) => {
  const [sort, setSort] = useState<Sort>('similar');
  const {width} = useWindowDimensions();
  const size = (width - 12 * 2 - 12) / 2;
  const q = useInfiniteQuery({
    queryKey: ['publicKeepLists', sort],
    queryFn: ({pageParam}) => getPublicKeepLists(sort, pageParam),
    initialPageParam: 0,
    getNextPageParam: last => last.nextOffset ?? undefined,
  });
  // 서버가 offset 페이징이라 페이지 사이에 항목이 겹칠 수 있다
  const lists = [
    ...new Map(
      (q.data?.pages ?? []).flatMap(p => p.lists).map(l => [l.keepListId, l]),
    ).values(),
  ];

  return (
    <View style={tw`flex-1`}>
      <View style={tw`px-3 pt-3 pb-4`}>
        <SegmentedControl
          options={SORTS.map(([key, label]) => [key, t(label)] as const)}
          value={sort}
          onChange={setSort}
          testIDPrefix="public-sort"
        />
      </View>
      <FlatList
        testID="public-list"
        data={lists}
        numColumns={2}
        keyExtractor={l => String(l.keepListId)}
        columnWrapperStyle={tw`px-3 mb-4 justify-between`}
        onEndReached={() =>
          q.hasNextPage && !q.isFetchingNextPage && q.fetchNextPage()
        }
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          q.isPending ? undefined : q.isError ? (
            <View style={tw`items-center mt-20`}>
              <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}]`}>
                {t('불러오지 못했어요')}
              </CustomText>
              <TouchableOpacity
                testID="public-retry"
                accessibilityRole="button"
                onPress={() => q.refetch()}
                style={tw`mt-3 px-4 py-2 rounded-full bg-[${designatedColor.GRAY5}]`}>
                <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
                  {t('다시 시도')}
                </CustomText>
              </TouchableOpacity>
            </View>
          ) : (
            <CustomText
              style={tw`text-center mt-20 text-[${designatedColor.TEXT_MUTED}]`}>
              {t('아직 공개된 보관함이 없어요')}
            </CustomText>
          )
        }
        renderItem={({item}) => (
          <PublicKeepListCard
            title={item.name}
            subtitle={`by ${item.nickname}`}
            covers={item.covers}
            songCount={item.songCount}
            likes={item.likes}
            size={size}
            onPress={() => onPress(item.keepListId)}
          />
        )}
      />
    </View>
  );
};

export {PublicKeepListBrowse};
