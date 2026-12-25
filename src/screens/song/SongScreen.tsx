import React from 'react';
import {View, FlatList} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import tw from 'twrnc';
import {
  HomeStackParamList,
  KeepStackParamList,
  SearchStackParamList,
} from '../../types';
import {
  designatedColor,
  homeStackNavigations,
  keepStackNavigations,
  searchStackNavigations,
} from '../../constants';
import CustomText from '../../components/text/CustomText';
import {SongComment, SongInfo2, SongReview} from '../../components';
import {SongRelated} from '../../components/module/songDetail/SongRelated';
import {InlineBanner} from '../../components/ads/InlineBanner';
import {logButtonClick, logTrack} from '../../utils';
import * as amplitude from '@amplitude/analytics-react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {t} from '../../i18n';

type SongScreenProps =
  | StackScreenProps<
      KeepStackParamList,
      typeof keepStackNavigations.KEEP_SONG_DETAIL
    >
  | StackScreenProps<
      HomeStackParamList,
      typeof homeStackNavigations.SONG_DETAIL
    >
  | StackScreenProps<
      SearchStackParamList,
      typeof searchStackNavigations.SEARCH_SONG_DETAIL
    >;

function SongScreen(props: SongScreenProps) {
  const {
    songId,
    songNumber = null,
    songName,
    singerName,
    album,
    melonLink,
    isMr,
    isLive,
    lyricsVideoId = null,
  } = props.route?.params || {};


  const _onPressComment = (songNumber: number, songId: number) => {
    logTrack('song_comment_button_click');
    if ('navigate' in props.navigation) {
      if (props.route.name === keepStackNavigations.KEEP_SONG_DETAIL) {
        (
          props.navigation as StackScreenProps<KeepStackParamList>['navigation']
        ).navigate(keepStackNavigations.KEEP_COMMENT, {
          songNumber: songNumber,
          songId: songId,
        });
      } else if (props.route.name === homeStackNavigations.SONG_DETAIL) {
        (
          props.navigation as StackScreenProps<HomeStackParamList>['navigation']
        ).navigate(homeStackNavigations.COMMENT, {
          songNumber: songNumber,
          songId: songId,
        });
      } else if (
        props.route.name === searchStackNavigations.SEARCH_SONG_DETAIL
      ) {
        (
          props.navigation as StackScreenProps<SearchStackParamList>['navigation']
        ).navigate(searchStackNavigations.SEARCH_COMMENT, {
          songNumber: songNumber,
          songId: songId,
        });
      }
    }
  };

  const _onSongPress = (
    songId: number,
    songNumber: number,
    songName: string,
    singerName: string,
    album: string,
    melonLink: string,
    isMr: boolean,
    isLive: boolean,
    lyricsVideoId: string,
  ) => {
    amplitude.track('related_song_button_click');
    logButtonClick('related_song_button_click');
    if ('navigate' in props.navigation) {
      if (props.route.name === keepStackNavigations.KEEP_SONG_DETAIL) {
        (
          props.navigation as StackScreenProps<KeepStackParamList>['navigation']
        ).push(keepStackNavigations.KEEP_SONG_DETAIL, {
          songId: songId,
          songNumber: songNumber,
          songName: songName,
          singerName: singerName,
          album: album || '',
          melonLink: melonLink,
          isMr: isMr,
          isLive: isLive,
          lyricsVideoId: lyricsVideoId || '',
        });
      } else if (props.route.name === homeStackNavigations.SONG_DETAIL) {
        (
          props.navigation as StackScreenProps<HomeStackParamList>['navigation']
        ).push(homeStackNavigations.SONG_DETAIL, {
          songId: songId,
          songNumber: songNumber,
          songName: songName,
          singerName: singerName,
          album: album || '',
          melonLink: melonLink,
          isMr: isMr,
          isLive: isLive,
          lyricsVideoId: lyricsVideoId || '',
        });
      } else if (
        props.route.name === searchStackNavigations.SEARCH_SONG_DETAIL
      ) {
        (
          props.navigation as StackScreenProps<SearchStackParamList>['navigation']
        ).push(searchStackNavigations.SEARCH_SONG_DETAIL, {
          songId: songId,
          songNumber: songNumber,
          songName: songName,
          singerName: singerName,
          album: album || '',
          melonLink: melonLink,
          isMr: isMr,
          isLive: isLive,
          lyricsVideoId: lyricsVideoId || '',
        });
      }
    }
  };

  const renderHeader = () => (
    <View>
      <SongInfo2
        songId={songId}
        songNumber={songNumber || 0}
        songName={songName}
        singerName={singerName}
        album={album}
        melonLink={melonLink}
        isMr={isMr}
        isLive={isLive}
        lyricsVideoId={lyricsVideoId || ''}
        handleOnPressComment={_onPressComment}
      />
      {/* <SongAdditionInfo
        songId={songId}
        handleOnPressComment={() => {
          _onPressComment(songNumber, songId);
        }}
      /> */}
      <View>
        {/* <Text style={tw`text-white font-bold text-xl my-4`}>
          이 노래는 어떻송
        </Text> */}
        <SongReview songId={songId} />
        <SongComment
          songId={songId}
          handleOnPressComment={() => {
            _onPressComment(songNumber || 0, songId);
          }}
        />
      </View>
    </View>
  );

  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`,
        {
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}>
      {/* <View style={tw`items-start absolute top-0 left-0 z-50 w-full bg-black`}>
        <TouchableOpacity
          onPress={() => props.navigation.goBack()}
          style={tw`p-4`}>
          <ArrowLeftIcon width={28} height={28} />
        </TouchableOpacity>
      </View> */}

      <FlatList
        ListHeaderComponent={renderHeader}
        data={[]} // Empty data for the main FlatList as we only need it for scrolling
        renderItem={() => null} // No need to render any items
        ListFooterComponent={
          <>
            {/* 비슷한 노래는 100곡까지 이어진다. 그 아래에 두면 광고가 안 보인다. */}
            <InlineBanner />
            <SongRelated songId={songId} onSongPress={_onSongPress} />
            <CustomText
              style={tw`text-[${designatedColor.GRAY2}] text-[10px] text-center py-4`}>
              {t('곡 정보 출처: TJ미디어')}
            </CustomText>
          </>
        }
        keyExtractor={(item, index) => index.toString()} // Key extractor for FlatList
      />
    </View>
  );
}

export default SongScreen;
