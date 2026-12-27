import React, {useEffect, useRef, useState} from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import type {NaverMapViewRef} from '@mj-studio/react-native-naver-map';
import {designatedColor} from '../../constants';
import {KonoSongSpot} from '../../types';
import useSongName from '../../hooks/useSongName';
import CustomText from '../text/CustomText';
import {t} from '../../i18n';

const WIDTH = 170;
const HEIGHT = 34;
const PIN = 34; // 핀 머리 위로 띄운다
const FLOAT = 6;

type Placed = {spot: KonoSongSpot; x: number; y: number};

type SongBubblesProps = {
  mapRef: React.RefObject<NaverMapViewRef | null>;
  spots: KonoSongSpot[];
  settled: number; // 지도가 멈출 때마다 커진다. 움직이는 동안은 0
  onPress: (spot: KonoSongSpot) => void;
};

const Bubble = ({spot, onPress}: {spot: KonoSongSpot; onPress: () => void}) => {
  const [song] = spot.songs;
  const {title} = useSongName(song.songId, song.songName, song.artistName);
  const more = spot.songs.length - 1;
  return (
    <TouchableOpacity
      testID={`song-bubble-${spot.konoId}`}
      accessibilityRole="button"
      accessibilityLabel={t('{name}에 떠 있는 노래 {n}곡', {
        name: spot.name,
        n: spot.songs.length,
      })}
      activeOpacity={0.8}
      onPress={onPress}
      style={[
        styles.bubble,
        {
          backgroundColor: designatedColor.SURFACE,
          borderColor: designatedColor.ACCENT,
        },
      ]}>
      <CustomText numberOfLines={1} style={styles.text}>
        🎵 {title}
      </CustomText>
      {more > 0 && (
        <CustomText
          style={[styles.text, styles.more, {color: designatedColor.ACCENT}]}>
          {` +${more}`}
        </CustomText>
      )}
    </TouchableOpacity>
  );
};

// 지도 위에 얹은 말풍선. 지도 핀 안에 넣으면 그림으로 굳어 떠다니지 못한다.
const SongBubbles = ({mapRef, spots, settled, onPress}: SongBubblesProps) => {
  const {width, height} = useWindowDimensions();
  const [placed, setPlaced] = useState<Placed[]>([]);
  const last = useRef(Promise.resolve()); // 앞서 자리를 묻던 일
  const wave = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let stopped = false;
    const move = (toValue: number) =>
      Animated.timing(wave, {
        toValue,
        duration: 1600,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      });
    const loop = Animated.loop(Animated.sequence([move(1), move(0)]));
    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduce => !reduce && !stopped && loop.start())
      .catch(() => {});
    return () => {
      stopped = true;
      loop.stop();
    };
  }, [wave]);

  useEffect(() => {
    let stale = false;
    const place = async () => {
      const next: Placed[] = [];
      // 이 지도는 한 번에 한 점만 답하므로 차례로 묻는다
      for (const spot of settled ? spots : []) {
        const at = await mapRef.current?.coordinateToScreen({
          latitude: spot.lat,
          longitude: spot.lng,
        });
        if (stale) {
          return; // 묻는 사이 지도가 움직였다
        }
        if (!at?.isValid) {
          continue;
        }
        const {screenX: x, screenY: y} = at;
        const outside = x < 0 || x > width || y < 0 || y > height;
        const covered = next.some(
          p => Math.abs(p.x - x) < WIDTH && Math.abs(p.y - y) < HEIGHT + FLOAT,
        );
        if (!outside && !covered) {
          next.push({spot, x, y});
        }
      }
      setPlaced(next);
    };
    // 앞의 물음이 끝난 뒤에 묻는다: 지도가 답을 하나만 기다려서, 겹치면 답이 한 칸씩 밀린다
    last.current = last.current
      .then(() => (stale ? undefined : place()))
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [spots, settled, mapRef, width, height]);

  // 움직이는 동안은 옛 자리에 남지 않게 바로 숨긴다
  return settled ? (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {placed.map(({spot, x, y}, i) => (
        <Animated.View
          key={spot.konoId}
          pointerEvents="box-none"
          style={[
            styles.spot,
            {
              left: x - WIDTH / 2,
              top: y - PIN - HEIGHT - FLOAT,
              transform: [
                {
                  translateY: wave.interpolate({
                    inputRange: [0, 1],
                    outputRange: i % 2 ? [-FLOAT, FLOAT] : [FLOAT, -FLOAT],
                  }),
                },
              ],
            },
          ]}>
          <Bubble spot={spot} onPress={() => onPress(spot)} />
        </Animated.View>
      ))}
    </View>
  ) : null;
};

const styles = StyleSheet.create({
  spot: {position: 'absolute', width: WIDTH, alignItems: 'center'},
  bubble: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: WIDTH,
    height: HEIGHT,
    paddingHorizontal: 12,
    borderRadius: HEIGHT / 2,
    borderWidth: 1,
  },
  text: {fontSize: 13, fontWeight: '600', flexShrink: 1},
  more: {flexShrink: 0},
});

export default SongBubbles;
