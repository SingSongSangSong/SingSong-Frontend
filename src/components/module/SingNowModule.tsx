import React, {useEffect, useRef, useState} from 'react';
import {FlatList, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {useQuery} from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import {SectionHeader} from './SectionHeader';
import {SingNowCard} from '../card/SingNowCard';
import {PreferenceSheet} from '../message/PreferenceSheet';
import CustomText from '../text/CustomText';
import {designatedColor} from '../../constants';
import {getKeepV2} from '../../api/keep-api';
import {getSingNow} from '../../api/song-api';
import usePreference from '../../hooks/usePreference';
import {mergeSingNow} from '../../utils/singNow';
import {KeepSongV2} from '../../types';

interface SingNowModuleProps {
  onPressSongButton: (
    songId: number,
    songNumber: number,
    songName: string,
    singerName: string,
    album: string,
    melonLink: string,
    isMr: boolean,
    isLive: boolean,
    lyricsVideoId: string,
  ) => void;
  refreshing: boolean;
}

const SingNowModule = ({onPressSongButton, refreshing}: SingNowModuleProps) => {
  const [open, setOpen] = useState(false);
  const {preference, save} = usePreference();
  const listRef = useRef<FlatList>(null);

  // the viewer's own keeps, newest first (same call as the 보관함 screen); guests have a member row and token too
  const keepQ = useQuery({
    queryKey: ['singNowKeeps'],
    queryFn: () => getKeepV2('recent', -1, 10),
    select: (data: {data: {songs: KeepSongV2[]}}) => data.data.songs,
  });
  const singNowQ = useQuery({
    queryKey: ['singNow'],
    queryFn: getSingNow,
    retry: false, // an old server 404s; keep cards must not wait on retries
  });
  const refetchKeep = keepQ.refetch;
  const refetchSingNow = singNowQ.refetch;

  useEffect(() => {
    if (refreshing) {
      refetchKeep();
      refetchSingNow();
    }
  }, [refreshing, refetchKeep, refetchSingNow]);

  const loading = keepQ.isLoading || singNowQ.isPending;
  const hasRecs = (singNowQ.data?.songs.length ?? 0) > 0;
  // not picked yet: the server filled the gender from the account, so offer the choice instead of the basis line
  const pickGender = preference?.singGenderChosen === false;
  const items = mergeSingNow(keepQ.data ?? [], singNowQ.data?.songs ?? []);
  // wait for the saved preference: saving before it loads would overwrite the stored range
  const showTaste = !!preference && !!singNowQ.data?.needsTaste;

  if (!loading && items.length === 0 && !showTaste) {
    return null; // 추천도 보관곡도 없으면 모듈을 숨긴다
  }

  const close = () => setOpen(false);

  return (
    <View style={tw`w-full pt-6 pb-2`}>
      <SectionHeader
        title="지금 부를 노래"
        // only once the saved preference is loaded, or saving would wipe stored tags and range
        actionLabel={preference ? '취향 바꾸기' : undefined}
        onPressAction={() => setOpen(true)}
      />
      {hasRecs && (
        <View style={tw`flex-row items-center justify-between px-4 mb-2`}>
          {pickGender ? (
            <TouchableOpacity
              testID="singnow-pick-gender"
              accessibilityRole="button"
              onPress={() => setOpen(true)}>
              <CustomText
                style={tw`text-[${designatedColor.ACCENT}] text-[13px]`}>
                남자/여자 노래 고르기
              </CustomText>
            </TouchableOpacity>
          ) : (
            <CustomText
              numberOfLines={1}
              style={tw`flex-1 mr-2 text-[${designatedColor.TEXT_MUTED}] text-[13px]`}>
              {singNowQ.data?.basis ?? ''}
            </CustomText>
          )}
          <TouchableOpacity
            testID="singnow-more"
            accessibilityRole="button"
            disabled={singNowQ.isFetching}
            onPress={async () => {
              await refetchSingNow();
              listRef.current?.scrollToOffset({offset: 0, animated: true});
            }}>
            <CustomText
              style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px]`}>
              {singNowQ.isFetching ? '고르는 중…' : '다른 곡 보기'}
            </CustomText>
          </TouchableOpacity>
        </View>
      )}
      {loading ? (
        <View style={tw`flex-row px-4`}>
          {[0, 1, 2].map(i => (
            <View
              key={i}
              style={tw`w-36 h-32 mr-2 rounded-xl bg-[${designatedColor.LINE}]`}
            />
          ))}
        </View>
      ) : (
        <FlatList
          ref={listRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={tw`px-4`}
          data={items}
          keyExtractor={item => String(item.songId)}
          ListHeaderComponent={
            showTaste ? (
              <TouchableOpacity
                onPress={() => setOpen(true)}
                activeOpacity={0.8}
                style={tw`w-36 mr-2 p-3 rounded-xl justify-center bg-[${designatedColor.ACCENT_SOFT}]`}>
                <CustomText
                  style={tw`text-[${designatedColor.TEXT}] font-bold text-[16px]`}>
                  취향 고르기
                </CustomText>
                <CustomText
                  style={tw`text-[${designatedColor.TEXT_MUTED}] text-[12px] mt-1`}>
                  고르면 부를 노래를 골라 드려요
                </CustomText>
              </TouchableOpacity>
            ) : undefined
          }
          renderItem={({item}) => (
            <SingNowCard
              item={item}
              onPress={() =>
                onPressSongButton(
                  item.songId,
                  item.songNumber,
                  item.songName,
                  item.singerName,
                  item.album,
                  item.melonLink || '',
                  item.isMr,
                  item.isLive || false,
                  item.lyricsVideoId || '',
                )
              }
            />
          )}
        />
      )}
      {/* mounted only while open: the sheet reads its initial values once, so a late preference is never saved back as empty */}
      {open && (
        <PreferenceSheet
          visible
          initial={preference}
          initialTags={preference?.tags}
          showTags
          saveLabel="저장"
          onSave={async p => {
            const ok = await save(p);
            close();
            if (!ok) {
              Toast.show({
                type: 'selectedToast',
                text1: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
                position: 'bottom',
                visibilityTime: 2000,
              });
            }
          }}
          onSkip={close}
          onClose={close}
        />
      )}
    </View>
  );
};

export {SingNowModule};
