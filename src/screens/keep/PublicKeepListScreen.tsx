import React, {useEffect, useRef, useState} from 'react';
import {FlatList, Modal, TextInput, TouchableOpacity, View} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import {useQuery, useQueryClient} from '@tanstack/react-query';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import KeepSlotLimit from '../../components/message/KeepSlotLimit';
import {ExploreSongRow} from '../../components/item/ExploreSongRow';
import {designatedColor, keepStackNavigations} from '../../constants';
import {
  getPublicKeepListSongs,
  likeKeepList,
  reportKeepList,
} from '../../api/keepList-api';
import {postBlacklist} from '../../api/member-api';
import {requireLogin} from '../../utils/requireLogin';
import {importPlaylist} from '../../utils/playlist';
import {fullSlots} from '../../utils/keepSlots';
import {showToast} from '../../utils/toast';
import useGuestLogin from '../../hooks/useGuestLogin';
import {ExploreSong, KeepListSlots, KeepStackParamList} from '../../types';
import {msg, t} from '../../i18n';

type Props = StackScreenProps<
  KeepStackParamList,
  typeof keepStackNavigations.KEEP_PUBLIC_LIST
>;

const RETRY = msg('잠시 후 다시 시도해 주세요');

function PublicKeepListScreen({navigation, route}: Props) {
  const {keepListId} = route.params;
  const qc = useQueryClient();
  const {isGuest, goLogin} = useGuestLogin('list_like');
  const {data, error, isError, refetch} = useQuery({
    queryKey: ['publicKeepList', keepListId],
    queryFn: () => getPublicKeepListSongs(keepListId),
    retry: false,
  });
  const [like, setLike] = useState<{liked: boolean; likes: number} | null>(
    null,
  );
  const [menu, setMenu] = useState<'none' | 'menu' | 'report'>('none');
  const [reason, setReason] = useState('');
  const [limit, setLimit] = useState<KeepListSlots | null>(null);
  const busy = useRef(false); // state updates too late to stop a double tap

  const notFound = (error as any)?.response?.status === 404;
  useEffect(() => {
    if (notFound) {
      qc.invalidateQueries({queryKey: ['publicKeepLists']});
      qc.invalidateQueries({queryKey: ['keepListRecommend']});
      showToast(t('볼 수 없는 보관함이에요'));
      navigation.goBack();
    }
  }, [notFound]); // eslint-disable-line react-hooks/exhaustive-deps -- 한 번만

  if (isError && !notFound) {
    return (
      <View
        style={tw`flex-1 items-center justify-center bg-[${designatedColor.BACKGROUND_BLACK}]`}>
        <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}]`}>
          {t('보관함을 불러오지 못했어요')}
        </CustomText>
        <TouchableOpacity
          testID="public-detail-retry"
          accessibilityRole="button"
          onPress={() => refetch()}
          style={tw`mt-3 p-2`}>
          <CustomText style={tw`text-[${designatedColor.ACCENT}]`}>
            {t('다시 시도')}
          </CustomText>
        </TouchableOpacity>
      </View>
    );
  }
  if (!data) {
    return <View style={tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`} />;
  }

  const {list, songs} = data;
  const shown = like ?? {liked: list.liked, likes: list.likes};

  // 둘러보기에서 빠지게 하고 뒤로 간다
  const leave = (message: string) => {
    showToast(message);
    qc.invalidateQueries({queryKey: ['publicKeepLists']});
    qc.invalidateQueries({queryKey: ['keepListRecommend']});
    navigation.goBack();
  };

  const toggleLike = async () => {
    if (isGuest === null || busy.current) {
      return;
    }
    busy.current = true;
    if (isGuest) {
      const mine = (await goLogin()) ? (await refetch()).data : null;
      if (!mine || mine.list.liked) {
        busy.current = false; // 닫았거나, 회원으로 이미 누른 좋아요라 또 누르면 꺼진다
        return;
      }
    }
    const prev = shown;
    setLike({
      liked: !prev.liked,
      likes: Math.max(0, prev.likes + (prev.liked ? -1 : 1)),
    });
    try {
      await likeKeepList(keepListId);
      qc.invalidateQueries({queryKey: ['publicKeepLists']});
      qc.invalidateQueries({queryKey: ['publicKeepList', keepListId]});
    } catch {
      setLike(prev);
      showToast(t(RETRY));
    } finally {
      busy.current = false;
    }
  };

  const importAll = async () => {
    if (busy.current) {
      return;
    }
    busy.current = true;
    try {
      if (!(await requireLogin('keep'))) {
        return;
      }
      const r = await importPlaylist(
        list.name,
        songs.map(s => s.songId),
      );
      if (r === 'ok') {
        showToast(t('보관함에 담았어요'));
      } else {
        const slots = await fullSlots();
        if (slots) {
          setLimit(slots);
        } else {
          showToast(t('보관함 리스트가 가득 찼어요'));
        }
      }
    } catch {
      showToast(t(RETRY));
    } finally {
      busy.current = false;
    }
  };

  const report = async () => {
    if (busy.current) {
      return;
    }
    busy.current = true;
    try {
      await reportKeepList(keepListId, reason.trim().slice(0, 255));
    } catch {
      showToast(t(RETRY));
      return;
    } finally {
      busy.current = false;
    }
    leave(t('신고했어요'));
  };

  const hide = async () => {
    if (busy.current) {
      return;
    }
    busy.current = true;
    try {
      await postBlacklist(list.memberId);
    } catch {
      showToast(t(RETRY));
      return;
    } finally {
      busy.current = false;
    }
    leave(t('이 사람의 보관함을 숨겼어요'));
  };

  const onPressSong = (s: ExploreSong) =>
    navigation.push(keepStackNavigations.KEEP_SONG_DETAIL, {
      songId: s.songId,
      songNumber: s.songNumber,
      songName: s.songName,
      singerName: s.singerName,
      album: s.album,
      melonLink: s.melonLink || '',
      isMr: s.isMr,
      isLive: s.isLive || false,
      lyricsVideoId: s.lyricsVideoId || '',
    });

  const menuRow = (testID: string, label: string, onPress: () => void) => (
    <TouchableOpacity
      testID={testID}
      accessibilityRole="button"
      style={tw`p-3`}
      onPress={onPress}>
      <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
        {label}
      </CustomText>
    </TouchableOpacity>
  );

  return (
    <View style={tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`}>
      <FlatList
        data={songs}
        keyboardShouldPersistTaps="handled"
        keyExtractor={s => String(s.songId)}
        contentContainerStyle={tw`pb-28`}
        renderItem={({item}) => (
          <ExploreSongRow song={item} onPressSong={onPressSong} />
        )}
        ListHeaderComponent={
          <View style={tw`px-4 pt-4 pb-3`}>
            <View style={tw`flex-row items-start`}>
              <View style={tw`flex-1`}>
                <CustomText
                  style={tw`text-[${designatedColor.TEXT}] text-[20px] font-bold`}>
                  {list.name}
                </CustomText>
                <CustomText
                  style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px] mt-1`}>
                  {`by ${list.nickname}`}
                </CustomText>
              </View>
              <TouchableOpacity
                testID="public-more"
                accessibilityRole="button"
                accessibilityLabel={t('더보기')}
                hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
                onPress={() => setMenu(m => (m === 'none' ? 'menu' : 'none'))}>
                <CustomText
                  style={tw`text-[${designatedColor.TEXT}] text-[22px]`}>
                  ⋯
                </CustomText>
              </TouchableOpacity>
            </View>
            {menu === 'menu' ? (
              <View>
                {isGuest === false
                  ? menuRow('public-report', t('신고하기'), () =>
                      setMenu('report'),
                    )
                  : null}
                {menuRow('public-hide', t('이 사람 숨기기'), hide)}
              </View>
            ) : null}
            {menu === 'report' ? (
              <View style={tw`mt-2`}>
                <TextInput
                  testID="public-report-input"
                  accessibilityLabel={t('신고 사유')}
                  cursorColor={designatedColor.ACCENT}
                  style={tw`p-3 border-[0.3px] border-[${designatedColor.LINE}] text-[${designatedColor.TEXT}]`}
                  placeholder={t('신고 사유 (선택)')}
                  placeholderTextColor={designatedColor.TEXT_MUTED}
                  maxLength={255}
                  value={reason}
                  onChangeText={setReason}
                />
                <TouchableOpacity
                  testID="public-report-submit"
                  accessibilityRole="button"
                  style={tw`bg-[${designatedColor.ACCENT}] py-3 mt-2`}
                  onPress={report}>
                  <CustomText
                    style={tw`text-[${designatedColor.ON_ACCENT}] text-center`}>
                    {t('신고하기')}
                  </CustomText>
                </TouchableOpacity>
              </View>
            ) : null}
            <View style={tw`flex-row items-center mt-3`}>
              <TouchableOpacity
                testID="public-like"
                accessibilityRole="button"
                accessibilityLabel={
                  shown.liked ? t('좋아요 취소') : t('좋아요')
                }
                accessibilityState={{selected: shown.liked}}
                hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
                onPress={toggleLike}>
                <CustomText
                  style={tw`text-[16px] text-[${
                    shown.liked
                      ? designatedColor.ACCENT
                      : designatedColor.TEXT_MUTED
                  }]`}>
                  {`♥ ${shown.likes}`}
                </CustomText>
              </TouchableOpacity>
              <TouchableOpacity
                testID="public-import"
                accessibilityRole="button"
                accessibilityLabel={t('통째로 담기')}
                style={tw`flex-1 ml-4 bg-[${designatedColor.ACCENT}] py-3`}
                onPress={importAll}>
                <CustomText
                  style={tw`text-[${designatedColor.ON_ACCENT}] text-center`}>
                  {t('통째로 담기')}
                </CustomText>
              </TouchableOpacity>
            </View>
          </View>
        }
      />
      <Modal
        transparent
        animationType="fade"
        visible={!!limit}
        onRequestClose={() => setLimit(null)}>
        <View style={tw`flex-1 justify-end bg-black/50`}>
          <View style={tw`p-5 bg-[${designatedColor.BACKGROUND_BLACK}]`}>
            {limit ? (
              <KeepSlotLimit slots={limit} onLeave={() => setLimit(null)} />
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

export default PublicKeepListScreen;
