import React, {useState} from 'react';
import {ScrollView, StyleSheet, TouchableOpacity, View} from 'react-native';
import * as amplitude from '@amplitude/analytics-react-native';
import {designatedColor} from '../../constants';
import {KonoSong} from '../../types';
import {floatKonoSong, pickKonoSong} from '../../api/kono-api';
import queryClient from '../../api/queryClient';
import {addKeep} from '../../utils/keepActions';
import {showToast} from '../../utils/toast';
import useSongName from '../../hooks/useSongName';
import CustomText from '../text/CustomText';
import {t} from '../../i18n';

const Row = ({konoId, song}: {konoId: number; song: KonoSong}) => {
  const {title, sub} = useSongName(song.songId, song.songName, song.artistName);
  const [busy, setBusy] = useState(false);
  const [kept, setKept] = useState(false);

  const press = async () => {
    setBusy(true);
    try {
      if (song.mine) {
        await floatKonoSong(konoId, song.songId, false);
        queryClient.invalidateQueries({queryKey: ['konoSongs']});
        showToast(t('지도에서 내렸어요'));
      } else if (await addKeep(song.songId)) {
        setKept(true);
        amplitude.track('kono_song_pick');
        showToast(t('보관함에 추가되었습니다.'));
        pickKonoSong(konoId, song.songId).catch(e =>
          console.warn('담았다고 알리기 실패:', e),
        );
      }
    } catch {
      showToast(t('잠시 후 다시 시도해 주세요'));
    } finally {
      setBusy(false);
    }
  };

  const label = song.mine
    ? t('내리기')
    : kept
    ? t('✓ 담았어요')
    : t('나도 부를래');

  return (
    <View style={styles.row}>
      <View style={styles.names}>
        <CustomText numberOfLines={1} style={styles.title}>
          {title}
        </CustomText>
        <CustomText
          numberOfLines={1}
          style={[styles.sub, {color: designatedColor.TEXT_MUTED}]}>
          {song.songNumber ? `TJ ${song.songNumber} · ${sub}` : sub}
        </CustomText>
      </View>
      <TouchableOpacity
        testID={`kono-song-${song.songId}`}
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${label}`}
        hitSlop={5}
        disabled={busy || kept}
        onPress={press}
        style={[
          styles.button,
          song.mine || kept
            ? {borderColor: designatedColor.LINE_STRONG}
            : {
                borderColor: designatedColor.ACCENT,
                backgroundColor: designatedColor.ACCENT,
              },
        ]}>
        <CustomText
          style={[
            styles.buttonText,
            !song.mine && !kept && {color: designatedColor.ON_ACCENT},
          ]}>
          {label}
        </CustomText>
      </TouchableOpacity>
    </View>
  );
};

// 코노 카드 안의 "여기서 부른 노래". 이름과 시각은 서버도 주지 않는다.
const KonoSongList = ({konoId, songs}: {konoId: number; songs: KonoSong[]}) => (
  <View style={styles.box}>
    <CustomText style={styles.head}>{t('🎵 여기서 부른 노래')}</CustomText>
    <ScrollView style={styles.list} nestedScrollEnabled>
      {songs.map(song => (
        <Row key={song.songId} konoId={konoId} song={song} />
      ))}
    </ScrollView>
  </View>
);

const styles = StyleSheet.create({
  box: {marginTop: 12},
  head: {fontSize: 13, fontWeight: '700'},
  list: {maxHeight: 156}, // 세 줄 남짓: 카드가 지도를 다 가리지 않게
  row: {flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48},
  names: {flex: 1},
  title: {fontSize: 14, fontWeight: '600'},
  sub: {fontSize: 12, marginTop: 1},
  button: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    borderWidth: 1,
    justifyContent: 'center',
  },
  buttonText: {fontSize: 13, fontWeight: '600'},
});

export default KonoSongList;
