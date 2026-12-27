import React from 'react';
import {ActivityIndicator, View} from 'react-native';
import * as amplitude from '@amplitude/analytics-react-native';
import tw from 'twrnc';
import type {StarterSong} from '../../api/song-api';
import {designatedColor} from '../../constants';
import useStarterSongs from '../../hooks/useStarterSongs';
import {t} from '../../i18n';
import {SongRow} from '../item/SongRow';
import {SectionHeader} from './SectionHeader';

const MAX = 20;

type Props = {
  from: 'search' | 'empty';
  onPressSong: (song: StarterSong) => void;
};

// 검색 화면의 대표곡 세로 목록. 못 받으면 아무것도 안 보인다.
const StarterSongs = ({from, onPressSong}: Props) => {
  const {songs, loading} = useStarterSongs(true);
  if (loading) {
    return (
      <ActivityIndicator style={tw`py-6`} color={designatedColor.VIOLET} />
    );
  }
  if (songs.length === 0) {
    return null;
  }
  return (
    <View style={tw`pt-4 pb-6`}>
      <SectionHeader title={t('아는 노래 찾기')} />
      {songs.slice(0, MAX).map(song => (
        <SongRow
          key={song.songId}
          songId={song.songId}
          songNumber={song.songNumber}
          songName={song.songName}
          singerName={song.singerName}
          album={song.album}
          isMr={song.isMr}
          isLive={song.isLive}
          numberFrom="starter"
          onPress={() => {
            amplitude.track('starter_song_click', {from, kind: song.kind});
            onPressSong(song);
          }}
        />
      ))}
    </View>
  );
};

export {StarterSongs};
