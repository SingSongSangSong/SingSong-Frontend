import React, {useCallback, useEffect, useRef, useState} from 'react';
import {AppState, FlatList, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {useQuery} from '@tanstack/react-query';
import * as amplitude from '@amplitude/analytics-react-native';
import Toast from 'react-native-toast-message';
import {SectionHeader} from './SectionHeader';
import {SingNowCard} from '../card/SingNowCard';
import {PreferenceSheet} from '../message/PreferenceSheet';
import CustomText from '../text/CustomText';
import {designatedColor} from '../../constants';
import {getSingNow} from '../../api/song-api';
import usePreference from '../../hooks/usePreference';
import useRecentKeeps from '../../hooks/useRecentKeeps';
import {mergeSingNow, SingNowSource} from '../../utils/singNow';
import {getLang, t} from '../../i18n';
import {tServer} from '../../i18n/server';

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
    source?: SingNowSource,
  ) => void;
  refreshing: boolean;
}

// 이만큼 지나 앱으로 돌아오면 새로 온 것으로 본다. 그 안에는 고르던 목록을 섞지 않는다.
const STALE_MS = 30 * 60 * 1000;

const SingNowModule = ({onPressSongButton, refreshing}: SingNowModuleProps) => {
  const [open, setOpen] = useState(false);
  // 다른 곡 보기를 누른 뒤에는 최근 본 곡을 뺀다: 남겨 두면 앞 카드가 그대로라 안 바뀐 것처럼 보인다
  const [hideRecent, setHideRecent] = useState(false);
  const {preference, save} = usePreference();
  const listRef = useRef<FlatList>(null);
  const restarts = useRef(0); // 처음부터 다시 받은 횟수

  const keepQ = useRecentKeeps();
  const singNowQ = useQuery({
    queryKey: ['singNow'],
    queryFn: getSingNow,
    retry: false, // an old server 404s; keep cards must not wait on retries
  });
  const refetchKeep = keepQ.refetch;
  const refetchSingNow = singNowQ.refetch;

  // 최근 본 곡이 다시 맨 앞에 온다
  const restart = useCallback(() => {
    restarts.current += 1;
    setHideRecent(false);
    listRef.current?.scrollToOffset({offset: 0, animated: false});
    refetchSingNow();
  }, [refetchSingNow]);

  const showOthers = async () => {
    amplitude.track('sing_now_more');
    const before = restarts.current;
    const {isSuccess} = await refetchSingNow();
    // 못 받았으면 그대로 둔다. 기다리는 사이에 처음부터 다시 받았으면 그쪽을 따른다
    if (isSuccess && restarts.current === before) {
      setHideRecent(true);
    }
    listRef.current?.scrollToOffset({offset: 0, animated: true});
  };

  useEffect(() => {
    if (refreshing) {
      refetchKeep();
      restart();
    }
  }, [refreshing, refetchKeep, restart]);

  // 홈은 앱이 켜져 있는 동안 계속 붙어 있어, 다음 날 백그라운드에서 돌아오면 어제 목록이 남아 있다
  const loadedAt = singNowQ.dataUpdatedAt;
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active' && Date.now() - loadedAt > STALE_MS) {
        restart();
      }
    });
    return () => subscription.remove();
  }, [loadedAt, restart]);

  const loading = keepQ.isLoading || singNowQ.isPending;
  const hasRecs = (singNowQ.data?.songs.length ?? 0) > 0;
  // not picked yet: the server filled the gender from the account, so offer the choice instead of the basis line
  const pickGender = preference?.singGenderChosen === false;
  const recent = singNowQ.data?.recent ?? [];
  const recs = singNowQ.data?.songs ?? [];
  const items = hideRecent
    ? mergeSingNow(
        keepQ.data ?? [],
        recs.filter(s => !recent.some(r => r.songId === s.songId)),
      )
    : mergeSingNow(keepQ.data ?? [], recs, recent);
  // wait for the saved preference: saving before it loads would overwrite the stored range
  // 외국어 화면은 바로 위 "아는 노래 찾기"에서 고른다
  const showTaste =
    getLang() === 'ko' && !!preference && !!singNowQ.data?.needsTaste;

  if (!loading && items.length === 0 && !showTaste) {
    return null; // 추천도 보관곡도 없으면 모듈을 숨긴다
  }

  const close = () => setOpen(false);

  return (
    <View style={tw`w-full pt-4 pb-2`}>
      <SectionHeader
        title={t('지금 부를 노래')}
        // only once the saved preference is loaded, or saving would wipe stored tags and range
        actionLabel={preference ? t('취향 바꾸기') : undefined}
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
                {t('남자/여자 노래 고르기')}
              </CustomText>
            </TouchableOpacity>
          ) : (
            <CustomText
              numberOfLines={1}
              style={tw`flex-1 mr-2 text-[${designatedColor.TEXT_MUTED}] text-[13px]`}>
              {tServer(singNowQ.data?.basis ?? '')}
            </CustomText>
          )}
          <TouchableOpacity
            testID="singnow-more"
            accessibilityRole="button"
            disabled={singNowQ.isFetching}
            onPress={showOthers}>
            <CustomText
              style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px]`}>
              {singNowQ.isFetching ? t('고르는 중…') : t('다른 곡 보기')}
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
                  {t('취향 고르기')}
                </CustomText>
                <CustomText
                  style={tw`text-[${designatedColor.TEXT_MUTED}] text-[12px] mt-1`}>
                  {t('고르면 부를 노래를 골라 드려요')}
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
                  item.source,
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
          saveLabel={t('저장')}
          onSave={async p => {
            const ok = await save(p);
            close();
            if (!ok) {
              Toast.show({
                type: 'selectedToast',
                text1: t('저장하지 못했어요. 잠시 후 다시 시도해 주세요.'),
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
