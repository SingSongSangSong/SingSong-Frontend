import React, {useRef, useState} from 'react';
import {FlatList, Image, Share, TouchableOpacity, View} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import {useQuery} from '@tanstack/react-query';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {PlaylistCover} from '../../components/module/PlaylistCover';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {getWeeklyPlaylist} from '../../api/game-api';
import useGuestLogin from '../../hooks/useGuestLogin';
import {showToast} from '../../utils/toast';
import {playlistShareText, playlistTitle} from '../../utils/game';
import {importPlaylist} from '../../utils/playlist';
import {PlaygroundStackParamList, WeeklyPlaylistSong} from '../../types';
import {SongName} from '../../hooks/useSongName';
import {getLang, t} from '../../i18n';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_PLAYLIST
>;

function PlaylistScreen({route}: Props) {
  const {playlistId} = route.params;
  const {isGuest, goLogin} = useGuestLogin('keep');
  const {data, isError} = useQuery({
    queryKey: ['weeklyPlaylist', playlistId],
    queryFn: () => getWeeklyPlaylist(playlistId),
    retry: false, // 404·offline should show the message now, not after ~7s of retries
  });
  const [saved, setSaved] = useState(false);
  const busy = useRef(false); // state updates too late to stop a double tap

  const save = async () => {
    if (isGuest === null || !data || busy.current || saved) {
      return;
    }
    busy.current = true;
    try {
      if (isGuest && !(await goLogin())) {
        return;
      }
      const r = await importPlaylist(
        playlistTitle(data),
        data.songs.map(s => s.songId),
      );
      if (r === 'full') {
        showToast(t('보관함 리스트가 가득 찼어요'));
      } else {
        setSaved(true);
        showToast(t('보관함에 담았어요'));
      }
    } catch {
      showToast(t('담지 못했어요'));
    } finally {
      busy.current = false;
    }
  };

  const share = async () => {
    if (data) {
      await Share.share({
        message: playlistShareText(playlistTitle(data), data.songs),
      }).catch(() => {});
    }
  };

  if (isError) {
    return (
      <View
        style={tw`flex-1 items-center justify-center bg-[${designatedColor.BACKGROUND_BLACK}]`}>
        <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}]`}>
          {t('플리를 불러오지 못했어요')}
        </CustomText>
      </View>
    );
  }
  if (!data) {
    return <View style={tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`} />;
  }

  const description =
    getLang() === 'ko' ? data.description : data.descriptionEn;
  const covers = data.songs
    .map(s => s.album)
    .filter(a => a.startsWith('http'))
    .slice(0, 4);

  const row = ({item}: {item: WeeklyPlaylistSong}) => (
    <View style={tw`flex-row items-center px-4 py-2`}>
      {item.album.startsWith('http') ? (
        <Image
          source={{uri: item.album}}
          style={tw`w-[44px] h-[44px] rounded-[8px]`}
        />
      ) : (
        <View
          style={tw`w-[44px] h-[44px] rounded-[8px] bg-[${designatedColor.SURFACE}]`}
        />
      )}
      <View style={tw`flex-1 ml-3`}>
        <SongName
          song={{
            songId: item.songId,
            songName: item.title,
            singerName: item.artist,
          }}>
          {({title, sub, lines}) => (
            <>
              <CustomText
                numberOfLines={1}
                style={tw`text-[${designatedColor.TEXT}] text-[15px] font-bold`}>
                {title}
              </CustomText>
              <CustomText
                numberOfLines={lines}
                style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px]`}>
                {sub}
              </CustomText>
            </>
          )}
        </SongName>
      </View>
      <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px]`}>
        {`TJ ${item.songNumber}`}
      </CustomText>
    </View>
  );

  return (
    <View style={tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`}>
      <FlatList
        data={data.songs}
        keyExtractor={s => String(s.songId)}
        renderItem={row}
        contentContainerStyle={tw`pb-28`}
        ListHeaderComponent={
          <View style={tw`items-center px-4 pt-4 pb-3`}>
            <PlaylistCover covers={covers} size={180} />
            <CustomText
              style={tw`text-[${designatedColor.TEXT}] text-[20px] font-bold mt-4`}>
              {playlistTitle(data)}
            </CustomText>
            {description ? (
              <CustomText
                style={tw`text-[${designatedColor.TEXT_MUTED}] mt-1 text-center`}>
                {description}
              </CustomText>
            ) : null}
            <CustomText
              style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px] mt-1`}>
              {t('{n}곡', {n: data.songs.length})}
            </CustomText>
          </View>
        }
      />
      <View
        style={tw`absolute left-0 right-0 bottom-0 flex-row px-4 pt-3 pb-8 bg-[${designatedColor.BACKGROUND_BLACK}]`}>
        <TouchableOpacity
          onPress={save}
          disabled={saved}
          accessibilityRole="button"
          accessibilityLabel={saved ? t('담았어요') : t('내 보관함에 담기')}
          accessibilityState={{disabled: saved}}
          activeOpacity={0.85}
          style={tw`flex-1 min-h-[48px] rounded-[14px] items-center justify-center bg-[${designatedColor.ACCENT}]`}>
          <CustomText
            style={tw`text-[${designatedColor.ON_ACCENT}] text-[16px] font-bold`}>
            {saved ? t('담았어요') : t('내 보관함에 담기')}
          </CustomText>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={share}
          accessibilityRole="button"
          accessibilityLabel={t('공유')}
          activeOpacity={0.85}
          style={tw`ml-2 min-h-[48px] px-5 rounded-[14px] items-center justify-center bg-[${designatedColor.SURFACE}]`}>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[16px] font-bold`}>
            {t('공유')}
          </CustomText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default PlaylistScreen;
