import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AppState,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  NaverMapMarkerOverlay,
  NaverMapView,
  NaverMapViewRef,
  Region,
} from '@mj-studio/react-native-naver-map';
import Geolocation from '@react-native-community/geolocation';
import {
  check,
  openSettings,
  PERMISSIONS,
  request,
  RESULTS,
} from 'react-native-permissions';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {keepPreviousData, useQuery} from '@tanstack/react-query';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import * as amplitude from '@amplitude/analytics-react-native';
import Svg, {Circle, Path} from 'react-native-svg';
import {StackScreenProps} from '@react-navigation/stack';
import {designatedColor, konoStackNavigations} from '../../constants';
import {KonoPin, KonoSongSpot, KonoStackParamList} from '../../types';
import {getKono, getKonos, getKonoSongs} from '../../api/kono-api';
import {
  Box,
  distanceM,
  GANGNAM,
  inRegion,
  KONO_RATE_M,
  nearestTo,
  viewBox,
} from '../../utils/konoGeo';
import {showToast} from '../../utils/toast';
import useGuestLogin from '../../hooks/useGuestLogin';
import CustomText from '../../components/text/CustomText';
import KonoSheet from '../../components/kono/KonoSheet';
import KonoPromptCard from '../../components/kono/KonoPromptCard';
import SongBubbles from '../../components/kono/SongBubbles';
import {getLang, msg, t} from '../../i18n';

type Props = StackScreenProps<
  KonoStackParamList,
  typeof konoStackNavigations.KONO_MAP
>;
type Coord = {latitude: number; longitude: number};

const LOCATION =
  Platform.OS === 'ios'
    ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE
    : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;
const ASKED = 'konoLocationAsked';
const LOCATION_NOTICE = msg('위치를 켜면 내 주변 코노를 보고 평가할 수 있어요');
const PIN_IMAGE = {symbol: 'black'} as const; // 핀 500개에 매 렌더 새 객체를 넘기지 않게
const HINT_MS = 5000;
const NO_SPOTS: KonoSongSpot[] = [];
const CHIPS: [string, boolean][] = [
  [msg('전체'), false],
  [msg('코노만'), true],
];

const pinColor = (k: KonoPin) =>
  k.rated
    ? designatedColor.VIOLET
    : k.coin
    ? designatedColor.SECONDARY
    : designatedColor.TEXT_MUTED;

function KonoMapScreen({route}: Props) {
  const mapRef = useRef<NaverMapViewRef>(null);
  const insets = useSafeAreaInsets();
  const {isGuest, goLogin} = useGuestLogin('kono_rating');
  const [me, setMe] = useState<Coord | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  // 첫 위치 찾기가 끝나야 목록을 받는다: 내 위치를 아는데 강남역 코노가 먼저 뜨지 않게
  const [located, setLocated] = useState(false);
  const [noLocation, setNoLocation] = useState(false); // 거절·못 찾음: 둘러보기는 되고 평가만 막힌다
  const [coinOnly, setCoinOnly] = useState(false);
  const [pin, setPin] = useState<KonoPin | null>(null);
  const [settled, setSettled] = useState(0); // 지도가 멈춘 횟수. 움직이는 동안은 0
  const idles = useRef(0);
  const [region, setRegion] = useState<Region | null>(null); // 지금 보이는 곳. box는 이보다 넓다
  const [ratingId, setRatingId] = useState<number | null>(null); // 평가 카드를 연 코노

  const list = useQuery({
    queryKey: ['konos', box, coinOnly],
    queryFn: () => getKonos(box!, coinOnly),
    enabled: box !== null && located,
    placeholderData: keepPreviousData,
  });
  // 못 받아도 코노 지도는 그대로 쓴다(옛 서버에는 없는 주소)
  const songs = useQuery({
    queryKey: ['konoSongs', box],
    queryFn: () => getKonoSongs(box!),
    enabled: box !== null && located,
    placeholderData: keepPreviousData,
  });
  const found = songs.data?.konos ?? NO_SPOTS;
  const spots = useMemo(
    () => (coinOnly ? found.filter(s => s.coin) : found), // 핀이 없는 코노에 말풍선만 뜨지 않게
    [found, coinOnly],
  );
  const noSongs =
    songs.data !== undefined &&
    !songs.isPlaceholderData &&
    region !== null &&
    !spots.some(s => inRegion(region, s.lat, s.lng));
  // 받아 온 범위 안, 화면 밖에 있으면 그곳이 가장 가깝다
  const nearest = noSongs
    ? nearestTo(spots, region) ?? songs.data?.nearest
    : null;
  // 불렀어요 안내는 켠 뒤 한 번만 잠깐 보인다: 지도를 옮길 때마다 뜨면 거슬린다
  const [hint, setHint] = useState<'wait' | 'on' | 'done'>('wait');
  const noneAnywhere = noSongs && !nearest;
  useEffect(() => {
    if (noneAnywhere) {
      setHint(h => (h === 'wait' ? 'on' : h));
    }
  }, [noneAnywhere]);
  useEffect(() => {
    if (hint !== 'on') {
      return;
    }
    const timer = setTimeout(() => setHint('done'), HINT_MS);
    return () => clearTimeout(timer);
  }, [hint]);
  // 카카오 전화·링크가 들어 있어 react-query 메모리 캐시에만 둔다.
  const detail = useQuery({
    queryKey: ['kono', pin?.konoId],
    queryFn: () => getKono(pin!.konoId),
    enabled: pin !== null,
  });

  // 권한 창은 이 탭을 처음 열 때 한 번만. 그 뒤엔 내 위치 버튼이 다시 묻는다.
  const locate = async (fromButton: boolean) => {
    let status = await check(LOCATION);
    if (status === RESULTS.DENIED) {
      if (fromButton || !(await AsyncStorage.getItem(ASKED))) {
        await AsyncStorage.setItem(ASKED, '1');
        status = await request(LOCATION);
      }
    } else if (status === RESULTS.BLOCKED && fromButton) {
      openSettings();
      return;
    }
    if (status !== RESULTS.GRANTED && status !== RESULTS.LIMITED) {
      setLocated(true); // 거절이면 강남역 그대로
      setNoLocation(true);
      return;
    }
    Geolocation.getCurrentPosition(
      ({coords}) => {
        const c = {latitude: coords.latitude, longitude: coords.longitude};
        setMe(c);
        setNoLocation(false);
        setBox(null); // 옮긴 뒤 멈춘 화면으로 다시 받는다
        setLocated(true);
        mapRef.current?.animateCameraTo({...c, zoom: 15});
      },
      () => {
        setLocated(true);
        setNoLocation(true);
        fromButton && showToast(t('내 위치를 찾지 못했어요'));
      },
      {timeout: 10000, maximumAge: 60000},
    );
  };

  useEffect(() => {
    locate(false);
  }, []);

  // 설정에서 위치를 켜고 돌아오면 안내를 다시 누르지 않아도 내 위치로 간다
  useEffect(() => {
    if (!noLocation) {
      return;
    }
    const sub = AppState.addEventListener(
      'change',
      s => s === 'active' && locate(false),
    );
    return () => sub.remove();
  }, [noLocation]);

  useEffect(() => {
    if (detail.isError) {
      showToast(t('코노 정보를 불러오지 못했어요'));
      setPin(null);
    }
  }, [detail.isError]);

  const canRate =
    me !== null &&
    pin !== null &&
    distanceM(me.latitude, me.longitude, pin.lat, pin.lng) <= KONO_RATE_M;
  const banner = list.isError
    ? t('코노를 불러오지 못했어요')
    : list.data?.truncated
    ? t('지도를 더 확대해 주세요')
    : null;

  return (
    <View style={[styles.flex, {backgroundColor: designatedColor.BG}]}>
      <NaverMapView
        ref={mapRef}
        style={styles.flex}
        initialCamera={{
          latitude: GANGNAM.lat,
          longitude: GANGNAM.lng,
          zoom: 15,
        }}
        locale={
          getLang() === 'ko'
            ? undefined
            : getLang() === 'zh'
            ? 'zh-CN' // 번체(zh-TW)는 네이버 지도에 없어 영어로
            : getLang() === 'ja'
            ? 'ja'
            : 'en'
        }
        isShowZoomControls={false}
        isShowScaleBar={false}
        logoAlign="TopRight" // 아래 카드가 네이버 로고를 가리지 않게
        locationOverlay={me ? {isVisible: true, position: me} : undefined}
        onCameraChanged={() => setSettled(0)}
        onCameraIdle={({region: now}) => {
          setBox(viewBox(now));
          setRegion(now);
          setSettled(++idles.current);
        }}
        onTapMap={() => setPin(null)}>
        {list.data?.konos.map(k => {
          const on = k.konoId === pin?.konoId;
          return (
            <NaverMapMarkerOverlay
              key={k.konoId}
              latitude={k.lat}
              longitude={k.lng}
              image={PIN_IMAGE}
              tintColor={pinColor(k)}
              width={on ? 30 : 22}
              height={on ? 40 : 30}
              onTap={() => setPin(k)}
            />
          );
        })}
      </NaverMapView>
      <SongBubbles
        mapRef={mapRef}
        spots={spots}
        settled={settled}
        onPress={spot => {
          amplitude.track('kono_song_open');
          setPin(spot);
        }}
      />

      <View
        pointerEvents="box-none"
        style={[styles.top, {top: insets.top + 8}]}>
        <View style={styles.row}>
          {CHIPS.map(([label, coin]) => {
            const on = coinOnly === coin;
            return (
              <TouchableOpacity
                key={label}
                accessibilityRole="button"
                accessibilityState={{selected: on}}
                onPress={() => setCoinOnly(coin)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: on
                      ? designatedColor.ACCENT
                      : designatedColor.SURFACE,
                    borderColor: on
                      ? designatedColor.ACCENT
                      : designatedColor.LINE_STRONG,
                  },
                ]}>
                <CustomText
                  style={[
                    styles.chipText,
                    on && {color: designatedColor.ON_ACCENT},
                  ]}>
                  {t(label)}
                </CustomText>
              </TouchableOpacity>
            );
          })}
        </View>
        {banner && (
          <View
            style={[styles.banner, {backgroundColor: designatedColor.SURFACE}]}>
            <CustomText style={styles.chipText}>{banner}</CustomText>
          </View>
        )}
        {noSongs &&
          (nearest ? (
            <TouchableOpacity
              testID="kono-song-nearest"
              accessibilityRole="button"
              onPress={() => {
                amplitude.track('kono_song_nearest');
                mapRef.current?.animateCameraTo({
                  latitude: nearest.lat,
                  longitude: nearest.lng,
                  zoom: 15,
                });
              }}
              style={[
                styles.banner,
                {backgroundColor: designatedColor.SURFACE},
              ]}>
              <CustomText
                style={[styles.chipText, {color: designatedColor.ACCENT}]}>
                {t('🎵 가장 가까운 노래 보러 가기')}
              </CustomText>
            </TouchableOpacity>
          ) : hint === 'on' ? (
            <View
              style={[
                styles.banner,
                {backgroundColor: designatedColor.SURFACE},
              ]}>
              <CustomText style={styles.chipText}>
                {t('코노에서 ‘불렀어요’를 누르면 여기에 노래를 띄울 수 있어요')}
              </CustomText>
            </View>
          ) : null)}
        {noLocation && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t(LOCATION_NOTICE)}
            onPress={() => locate(true)}
            style={[
              styles.banner,
              styles.row,
              {backgroundColor: designatedColor.SURFACE},
            ]}>
            <CustomText style={[styles.chipText, styles.shrink]}>
              {t(LOCATION_NOTICE)}
            </CustomText>
            <CustomText
              style={[styles.chipText, {color: designatedColor.ACCENT}]}>
              {t('켜기')}
            </CustomText>
          </TouchableOpacity>
        )}
      </View>

      <View pointerEvents="box-none" style={styles.bottom}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t('내 위치')}
          onPress={() => locate(true)}
          style={[
            styles.locate,
            {
              backgroundColor: designatedColor.SURFACE,
              borderColor: designatedColor.LINE_STRONG,
            },
          ]}>
          <Svg
            width={22}
            height={22}
            viewBox="0 0 24 24"
            fill="none"
            stroke={designatedColor.TEXT}
            strokeWidth={2}
            strokeLinecap="round">
            <Path d="M2 12h3M19 12h3M12 2v3M12 19v3" />
            <Circle cx={12} cy={12} r={7} />
            <Circle cx={12} cy={12} r={3} />
          </Svg>
        </TouchableOpacity>
        {pin && ratingId === pin.konoId ? (
          <KonoPromptCard kono={pin} onClose={() => setRatingId(null)} />
        ) : (
          <KonoSheet
            kono={pin ? detail.data ?? null : null}
            at={pin}
            isGuest={isGuest === true}
            canRate={canRate}
            songs={found.find(s => s.konoId === pin?.konoId)?.songs}
            onRate={() => setRatingId(pin!.konoId)}
            onLogin={async () => {
              if ((await goLogin()) && canRate) {
                setRatingId(pin!.konoId);
              }
            }}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  top: {position: 'absolute', left: 12, right: 12, gap: 8},
  row: {flexDirection: 'row', gap: 8},
  chip: {
    paddingHorizontal: 14,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    justifyContent: 'center',
  },
  chipText: {fontSize: 13, fontWeight: '600'},
  shrink: {flexShrink: 1}, // 긴 외국어 문장이 띠 밖으로 넘치지 않게
  banner: {
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 17,
  },
  bottom: {position: 'absolute', left: 0, right: 0, bottom: 0},
  locate: {
    alignSelf: 'flex-end',
    marginRight: 12,
    marginBottom: 12,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default KonoMapScreen;
