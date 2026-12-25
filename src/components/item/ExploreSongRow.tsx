import React, {useEffect, useRef, useState} from 'react';
import {Image, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import WhiteLogoIcon from '../../assets/svg/whiteLogo.svg';
import useSing from '../../hooks/useSing';
import useUnknown from '../../hooks/useUnknown';
import {addKeep, removeKeep} from '../../utils/keepActions';
import {showToast} from '../../utils/toast';
import type {ExploreSong} from '../../types';
import {t} from '../../i18n';
import {tServer} from '../../i18n/server';
import useSongName from '../../hooks/useSongName';

const Chip = ({
  label,
  a11y,
  on,
  onPress,
  testID,
}: {
  label: string;
  a11y: string;
  on?: boolean;
  onPress: () => void;
  testID?: string;
}) => (
  <TouchableOpacity
    testID={testID}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={a11y}
    accessibilityState={{selected: !!on}}
    hitSlop={{top: 5, bottom: 5, left: 5, right: 5}}
    activeOpacity={0.8}
    style={tw`mr-1.5 mb-1 min-w-[34px] h-[34px] px-2 rounded-full border items-center justify-center ${
      on
        ? `bg-[${designatedColor.ACCENT}] border-[${designatedColor.ACCENT}]`
        : `border-[${designatedColor.LINE_STRONG}]`
    }`}>
    <CustomText
      style={tw`text-[15px] text-[${
        on ? designatedColor.ON_ACCENT : designatedColor.TEXT_MUTED
      }]`}>
      {label}
    </CustomText>
  </TouchableOpacity>
);

// 탐색 목록형 한 줄. 몰라요를 켜면 바로 숨긴다(서버는 다음 새로고침부터 뺀다).
const ExploreSongRow = ({
  song,
  onPressSong,
  onHiddenChange,
  onAdd,
  added,
}: {
  song: ExploreSong;
  onPressSong: (song: ExploreSong) => void;
  onHiddenChange?: (songId: number, hidden: boolean) => void; // 부모가 숨긴 곡을 빼고 3줄을 채우게
  onAdd?: () => void; // 주면 ☆ 대신 "담기" 칩(어울리는 곡 행)
  added?: boolean;
}) => {
  const {title, sub, lines} = useSongName(
    song.songId,
    song.songName,
    song.singerName,
  );
  const [kept, setKept] = useState(song.isKeep);
  const {sung, toggle} = useSing(song.songId, song.isSungToday);
  const {unknown, toggle: toggleUnknown} = useUnknown(song.songId, false);
  useEffect(() => {
    onHiddenChange?.(song.songId, unknown);
  }, [unknown]); // eslint-disable-line react-hooks/exhaustive-deps -- 콜백/곡은 unknown이 바뀔 때만 필요
  const pending = useRef(false);
  if (unknown) {
    return null;
  }
  const toggleKeep = async () => {
    if (pending.current) {
      return;
    }
    pending.current = true;
    try {
      const res = await (kept ? removeKeep(song.songId) : addKeep(song.songId));
      if (res !== null) {
        setKept(res); // null = 보관함 고르기 취소
      }
    } catch {
      showToast(t('잠시 후 다시 시도해 주세요'));
    } finally {
      pending.current = false;
    }
  };
  const reason =
    tServer(song.reasons?.[0] ?? '') || (song.isKeep ? t('보관한 곡') : '');
  return (
    <TouchableOpacity
      onPress={() => onPressSong(song)}
      activeOpacity={0.8}
      style={tw`flex-row items-center px-4 py-[9px]`}>
      {song.album ? (
        <Image
          source={{uri: song.album}}
          style={tw`w-[54px] h-[54px] rounded-[10px]`}
        />
      ) : (
        <View
          style={tw`w-[54px] h-[54px] rounded-[10px] bg-[${designatedColor.FIXED_BLACK}] items-center justify-center`}>
          <WhiteLogoIcon width={34} height={34} />
        </View>
      )}
      <View style={tw`flex-1 min-w-0 mx-3`}>
        <CustomText
          numberOfLines={1}
          style={tw`text-[16px] font-bold text-[${designatedColor.TEXT}]`}>
          {title}
        </CustomText>
        <CustomText
          numberOfLines={lines}
          style={tw`mt-0.5 text-[13px] text-[${designatedColor.TEXT_MUTED}]`}>
          {sub}
          {reason ? (
            <CustomText
              style={tw`text-[13px] text-[${designatedColor.SECONDARY}]`}>
              {` · ${reason}`}
            </CustomText>
          ) : null}
        </CustomText>
        <View
          testID={`chips-${song.songId}`}
          style={tw`flex-row flex-wrap mt-1.5`}>
          <Chip
            label={t('✓ 불렀어요')}
            a11y={t('{songName} 불렀어요', {songName: title})}
            on={sung}
            onPress={toggle}
          />
          <Chip
            label={t('몰라요')}
            a11y={t('{songName} 몰라요', {songName: title})}
            onPress={toggleUnknown}
            testID={`unknown-${song.songId}`}
          />
        </View>
      </View>
      {/* 세 번째 버튼(☆·담기)은 칩 줄에 두면 좁은 화면에서 혼자 다음 줄로 떨어져서 번호 밑에 둔다 */}
      <View style={tw`items-end`}>
        <View
          style={tw`px-[9px] py-1 rounded-[10px] bg-[${designatedColor.ACCENT_SOFT}]`}>
          <CustomText
            style={tw`text-[17px] font-extrabold text-[${designatedColor.ACCENT}]`}>
            {song.songNumber}
          </CustomText>
        </View>
        {onAdd ? (
          <View style={tw`mt-1.5 -mr-1.5`}>
            <Chip
              label={added ? t('✓ 담았어요') : t('+ 담기')}
              a11y={t('{songName} 담기', {songName: title})}
              on={added}
              onPress={onAdd}
            />
          </View>
        ) : (
          <TouchableOpacity
            testID={`keep-${song.songId}`}
            onPress={toggleKeep}
            accessibilityRole="button"
            accessibilityLabel={t('{songName} 보관', {songName: title})}
            accessibilityState={{selected: kept}}
            hitSlop={{top: 8, bottom: 8, left: 12, right: 12}}
            activeOpacity={0.8}
            style={tw`mt-1 w-[34px] h-[30px] items-center justify-center`}>
            <CustomText
              style={tw`text-[22px] text-[${
                kept ? designatedColor.ACCENT : designatedColor.TEXT_MUTED
              }]`}>
              {kept ? '★' : '☆'}
            </CustomText>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
};

export {ExploreSongRow};
