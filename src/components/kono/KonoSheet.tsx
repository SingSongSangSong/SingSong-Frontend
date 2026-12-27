import React from 'react';
import {Linking, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {designatedColor} from '../../constants';
import {
  KonoDetail,
  KonoItem,
  KonoMachine,
  KonoPin,
  KonoSong,
  KonoSongsPer1000,
} from '../../types';
import CustomText from '../text/CustomText';
import KonoSongList from './KonoSongList';
import {msg, t} from '../../i18n';

type KonoSheetProps = {
  kono: KonoDetail | null;
  at: Pick<KonoPin, 'lat' | 'lng'> | null; // 길찾기 목적지
  isGuest: boolean;
  canRate: boolean;
  songs?: KonoSong[]; // 지도에 떠 있는 노래
  onRate: () => void;
  onLogin: () => void;
};

const ITEMS: [Exclude<KonoItem, 'wait'>, string][] = [
  ['mic', msg('마이크')],
  ['clean', msg('청결')],
  ['sound', msg('음향')],
  ['newSongs', msg('최신곡')],
];
const WAIT = [msg('없음'), msg('조금'), msg('많음')]; // wait 1·2·3
const MACHINE: Record<KonoMachine, string> = {
  TJ: 'TJ',
  KY: msg('금영'),
  BOTH: msg('TJ·금영'),
};
const PRICE: Record<KonoSongsPer1000, string> = {
  0: msg('시간제 요금'),
  1: msg('천 원에 1곡 (1곡 1,000원)'),
  2: msg('천 원에 2곡 (1곡 500원)'),
  3: msg('천 원에 3곡 (1곡 약 330원)'),
  4: msg('천 원에 4곡 이상 (1곡 250원 이하)'),
};

// 카카오맵 앱이 없어도 열리는 주소. 이름과 좌표를 쉼표로 가르니 이름 속 쉼표는 뺀다
const routeUrl = (name: string, {lat, lng}: {lat: number; lng: number}) =>
  `https://map.kakao.com/link/to/${encodeURIComponent(
    name.replace(/,/g, ' '),
  )},${lat},${lng}`;

const Button = ({
  label,
  onPress,
  primary,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
}) => (
  <TouchableOpacity
    accessibilityRole="button"
    onPress={onPress}
    style={[
      styles.button,
      primary
        ? {backgroundColor: designatedColor.ACCENT}
        : [styles.outline, {borderColor: designatedColor.LINE_STRONG}],
    ]}>
    <CustomText
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.7}
      style={[
        styles.buttonText,
        primary && {color: designatedColor.ON_ACCENT},
      ]}>
      {label}
    </CustomText>
  </TouchableOpacity>
);

// 지도에서 핀을 누르면 아래에 뜨는 코노 카드. 항목은 응답 수(count)로 비었는지 본다 —
// raters는 기계·코인 표만 낸 사람도 세므로 기준이 될 수 없다.
const KonoSheet = ({
  kono,
  at,
  isGuest,
  canRate,
  songs = [],
  onRate,
  onLogin,
}: KonoSheetProps) => {
  if (!kono) {
    return null;
  }
  const {ratings} = kono;
  const empty = Object.values(ratings).every(r => r.count === 0);
  const meta = [
    kono.coin === null ? null : kono.coin ? t('코인') : t('일반'),
    kono.machine && t(MACHINE[kono.machine]),
  ]
    .filter(Boolean)
    .join(' · ');
  const muted = {color: designatedColor.TEXT_MUTED};
  const score = (avg: number | null, count: number) =>
    count > 0 && avg !== null ? Math.round(avg) : 0;
  const wait = score(ratings.wait.avg, ratings.wait.count);
  const price = kono.songsPer1000 == null ? null : t(PRICE[kono.songsPer1000]);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: designatedColor.SURFACE,
          borderColor: designatedColor.LINE_STRONG,
        },
      ]}>
      <View style={styles.header}>
        <CustomText style={styles.name} numberOfLines={1}>
          {kono.name}
        </CustomText>
        {meta !== '' && (
          <CustomText style={[styles.small, muted]}>{meta}</CustomText>
        )}
      </View>
      <CustomText style={[styles.small, muted]} numberOfLines={1}>
        {kono.address}
      </CustomText>

      {songs.length > 0 && (
        <KonoSongList key={kono.konoId} konoId={kono.konoId} songs={songs} />
      )}

      {empty && !price ? (
        <CustomText style={[styles.body, styles.gap, muted]}>
          {t('아직 평가가 없어요. 근처에서 앱을 켜면 평가할 수 있어요')}
        </CustomText>
      ) : null}
      {!empty && (
        <View style={styles.gap}>
          <View style={styles.grid}>
            {ITEMS.map(([key, ko]) => {
              const label = t(ko);
              const n = score(ratings[key].avg, ratings[key].count);
              return (
                <View
                  key={key}
                  accessible
                  accessibilityLabel={
                    n
                      ? t('{label} 3점 중 {n}점', {label, n})
                      : t('{label} 평가 없음', {label})
                  }
                  style={styles.item}>
                  <CustomText style={[styles.body, muted]}>{label} </CustomText>
                  <Text style={[styles.body, {color: designatedColor.ACCENT}]}>
                    {'●'.repeat(n)}
                  </Text>
                  <Text
                    style={[styles.body, {color: designatedColor.LINE_STRONG}]}>
                    {'○'.repeat(3 - n)}
                  </Text>
                </View>
              );
            })}
            <CustomText style={[styles.body, styles.item, muted]}>
              {t('({n}명)', {n: kono.raters})}
            </CustomText>
          </View>
          <CustomText style={[styles.body, styles.gap]}>
            {t('대기 {wait}', {wait: wait ? t(WAIT[wait - 1]) : '-'})}
          </CustomText>
        </View>
      )}
      {price && (
        <CustomText style={[styles.body, styles.gap]}>{price}</CustomText>
      )}

      {/* 평가 버튼은 라벨이 길어 따로 한 줄 */}
      <View style={[styles.row, styles.gap]}>
        {at && (
          <Button
            label={t('길찾기')}
            onPress={() => Linking.openURL(routeUrl(kono.name, at))}
          />
        )}
        {!!kono.phone && (
          <Button
            label={t('전화')}
            onPress={() => Linking.openURL(`tel:${kono.phone}`)}
          />
        )}
        {!!kono.placeUrl && (
          <Button
            label={t('카카오맵')}
            onPress={() => Linking.openURL(kono.placeUrl!)}
          />
        )}
      </View>
      {(isGuest || canRate) && (
        <View style={[styles.row, styles.rowGap]}>
          {isGuest ? (
            <Button
              label={t('로그인하고 평가하기')}
              onPress={onLogin}
              primary
            />
          ) : (
            <Button label={t('평가하기')} onPress={onRate} primary />
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 12,
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  header: {flexDirection: 'row', alignItems: 'center', gap: 8},
  name: {flex: 1, fontSize: 17, fontWeight: '700'},
  small: {fontSize: 12, marginTop: 2},
  body: {fontSize: 14},
  gap: {marginTop: 12},
  grid: {flexDirection: 'row', flexWrap: 'wrap', rowGap: 6},
  item: {width: '33%', flexDirection: 'row'},
  row: {flexDirection: 'row', gap: 8},
  rowGap: {marginTop: 8},
  button: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outline: {borderWidth: 1},
  buttonText: {fontSize: 14, fontWeight: '600'},
});

export default KonoSheet;
