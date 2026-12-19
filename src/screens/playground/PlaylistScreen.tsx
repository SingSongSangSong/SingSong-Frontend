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
import {playlistShareText} from '../../utils/game';
import {importPlaylist} from '../../utils/playlist';
import {PlaygroundStackParamList, WeeklyPlaylistSong} from '../../types';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_PLAYLIST
>;

function PlaylistScreen({route}: Props) {
  const {playlistId} = route.params;
  const {isGuest, goLogin} = useGuestLogin();
  const {data, isError} = useQuery({
    queryKey: ['weeklyPlaylist', playlistId],
    queryFn: () => getWeeklyPlaylist(playlistId),
    retry: false, // 404·offline should show the message now, not after ~7s of retries
  });
  const [saved, setSaved] = useState(false);
  const busy = useRef(false); // state updates too late to stop a double tap

  const save = async () => {
    if (isGuest) {
      goLogin();
      return;
    }
    if (isGuest === null || !data || busy.current || saved) {
      return;
    }
    busy.current = true;
    try {
      const r = await importPlaylist(
        data.title,
        data.songs.map(s => s.songId),
      );
      if (r === 'full') {
        showToast('보관함 리스트가 가득 찼어요');
      } else {
        setSaved(true);
        showToast('보관함에 담았어요');
      }
    } catch {
      showToast('담지 못했어요');
    } finally {
      busy.current = false;
    }
  };

  const share = async () => {
    if (data) {
      await Share.share({
        message: playlistShareText(data.title, data.songs),
      }).catch(() => {});
    }
  };

  if (isError) {
    return (
      <View
        style={tw`flex-1 items-center justify-center bg-[${designatedColor.BACKGROUND_BLACK}]`}>
        <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}]`}>
          플리를 불러오지 못했어요
        </CustomText>
      </View>
    );
  }
  if (!data) {
    return <View style={tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`} />;
  }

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
        <CustomText
          numberOfLines={1}
          style={tw`text-[${designatedColor.TEXT}] text-[15px] font-bold`}>
          {item.title}
        </CustomText>
        <CustomText
          numberOfLines={1}
          style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px]`}>
          {item.artist}
        </CustomText>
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
              {data.title}
            </CustomText>
            {data.description ? (
              <CustomText
                style={tw`text-[${designatedColor.TEXT_MUTED}] mt-1 text-center`}>
                {data.description}
              </CustomText>
            ) : null}
            <CustomText
              style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px] mt-1`}>
              {`${data.songs.length}곡`}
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
          accessibilityLabel={saved ? '담았어요' : '내 보관함에 담기'}
          accessibilityState={{disabled: saved}}
          activeOpacity={0.85}
          style={tw`flex-1 min-h-[48px] rounded-[14px] items-center justify-center bg-[${designatedColor.ACCENT}]`}>
          <CustomText
            style={tw`text-[${designatedColor.ON_ACCENT}] text-[16px] font-bold`}>
            {saved ? '담았어요' : '내 보관함에 담기'}
          </CustomText>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={share}
          accessibilityRole="button"
          accessibilityLabel="공유"
          activeOpacity={0.85}
          style={tw`ml-2 min-h-[48px] px-5 rounded-[14px] items-center justify-center bg-[${designatedColor.SURFACE}]`}>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[16px] font-bold`}>
            공유
          </CustomText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default PlaylistScreen;
