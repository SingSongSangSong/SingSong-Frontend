import React, {useEffect, useState} from 'react';
import {FlatList, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {useQuery} from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import {SectionHeader} from './SectionHeader';
import {SingNowCard} from '../card/SingNowCard';
import {PreferenceSheet} from '../message/PreferenceSheet';
import CustomText from '../text/CustomText';
import {designatedColor} from '../../constants';
import {getRecentKeep} from '../../api/keep-api';
import {getSingNow} from '../../api/song-api';
import usePreference from '../../hooks/usePreference';
import useMemberStore from '../../store/useMemberStore';
import {mergeSingNow} from '../../utils/singNow';
import {Song} from '../../types';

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
  // guests have no provider; there is no login prompt to send them to, so they get no taste entry
  const loggedIn = !!useMemberStore(state => state.provider);

  // same key and options as the old RecentKeepModule so the cache is shared
  const keepQ = useQuery({
    queryKey: ['recentKeepSongs'],
    queryFn: () => getRecentKeep(10),
    staleTime: 3600000,
    select: (data: {data: Song[]}) => data.data,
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

  const loading = keepQ.isPending || singNowQ.isPending;
  const items = mergeSingNow(keepQ.data ?? [], singNowQ.data?.songs ?? []);
  const showTaste = loggedIn && !!singNowQ.data?.needsTaste;

  if (!loading && items.length === 0 && !showTaste) {
    return null; // 추천도 보관곡도 없으면 모듈을 숨긴다
  }

  const close = () => setOpen(false);

  return (
    <View style={tw`w-full pt-6 pb-2`}>
      <SectionHeader
        title="지금 부를 노래"
        actionLabel={loggedIn ? '취향 바꾸기' : undefined}
        onPressAction={() => setOpen(true)}
      />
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
