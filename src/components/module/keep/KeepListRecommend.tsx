import React, {useState} from 'react';
import {FlatList, View} from 'react-native';
import tw from 'twrnc';
import {useQuery} from '@tanstack/react-query';
import {
  addKeepListSongs,
  getKeepListRecommend,
} from '../../../api/keepList-api';
import queryClient from '../../../api/queryClient';
import {addKeep, refreshKeepStore} from '../../../utils/keepActions';
import useGuestLogin from '../../../hooks/useGuestLogin';
import {onKeepChanged} from '../../../utils/reminder';
import {showToast} from '../../../utils/toast';
import {ExploreSong} from '../../../types';
import {SimilarPlaylist} from '../../../types/keepList';
import {SectionHeader} from '../SectionHeader';
import {ExploreSongRow} from '../../item/ExploreSongRow';
import {PublicKeepListCard} from '../../card/PublicKeepListCard';
import {t} from '../../../i18n';

const PAGE = 10;

type Props = {
  keepListId: number;
  onPressSong: (song: ExploreSong) => void;
  onPressPlaylist: (playlist: SimilarPlaylist) => void;
};

const CARD = 140;

const KeepListRecommend = ({
  keepListId,
  onPressSong,
  onPressPlaylist,
}: Props) => {
  const {data: rec} = useQuery({
    queryKey: ['keepListRecommend', keepListId],
    queryFn: () => getKeepListRecommend(keepListId),
  });
  const data = rec?.songs ?? [];
  const playlists = rec?.playlists ?? []; // 다시 불러오는 동안에도 data가 남아 카드가 깜빡이지 않는다
  const {isGuest} = useGuestLogin('keep');
  const [page, setPage] = useState(0);
  const [added, setAdded] = useState<number[]>([]);
  const add = async (songId: number) => {
    try {
      if (isGuest) {
        // 로그인하면 이 보관함은 내 것이 아니다: 회원의 보관함에 담는다
        if (await addKeep(songId)) {
          setAdded(a => [...a, songId]);
        }
        return;
      }
      await addKeepListSongs(keepListId, [songId]);
    } catch {
      showToast(t('잠시 후 다시 시도해 주세요'));
      return;
    }
    setAdded(a => [...a, songId]);
    onKeepChanged(true);
    // 담은 곡이 위쪽 보관함 목록에 바로 보이게 한다 (추천은 그대로 둬 카드가 사라지지 않는다)
    refreshKeepStore().catch(() => {});
    queryClient.invalidateQueries({queryKey: ['keepLists']});
  };
  if (!data.length && !playlists.length) {
    return null;
  }
  const cur = data.length ? page % Math.ceil(data.length / PAGE) : 0; // 다시 불러와 곡이 줄어도 빈 쪽이 되지 않게
  return (
    <View style={tw`mt-6`}>
      {data.length > 0 && (
        <>
          <SectionHeader
            title={t('이 보관함에 어울리는 곡')}
            actionLabel={data.length > PAGE ? t('다른 곡 보기') : undefined}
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
        </>
      )}
      {playlists.length > 0 && (
        <>
          <SectionHeader title={t('비슷한 플리')} />
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={playlists}
            keyExtractor={p => `${p.kind}-${p.id}`}
            contentContainerStyle={tw`px-4`}
            ItemSeparatorComponent={() => <View style={tw`w-3`} />}
            renderItem={({item}) => (
              <PublicKeepListCard
                title={item.title}
                subtitle={
                  item.kind === 'weekly'
                    ? t('이번 주 플리')
                    : `by ${item.nickname}`
                }
                covers={item.covers}
                songCount={item.songCount}
                size={CARD}
                onPress={() => onPressPlaylist(item)}
              />
            )}
          />
        </>
      )}
    </View>
  );
};

export {KeepListRecommend};
