import React from 'react';
import {TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import CustomText from '../text/CustomText';
import type {SingNowItem} from '../../utils/singNow';
import {getLang, t} from '../../i18n';
import {tServer} from '../../i18n/server';
import useSongName from '../../hooks/useSongName';

type SingNowCardProps = {
  item: SingNowItem;
  onPress: () => void;
  onPressNumber?: () => void; // 번호를 눌러 크게 본다
  sung?: boolean;
  onToggleSung?: () => void;
  onUnknown?: () => void;
  onAdd?: () => void;
  added?: boolean;
};

// 노래방에서 바로 찍을 수 있게 TJ 번호가 카드에서 가장 큰 글자다.
const SingNowCard = ({
  item,
  onPress,
  onPressNumber,
  sung,
  onToggleSung,
  onUnknown,
  onAdd,
  added,
}: SingNowCardProps) => {
  const {title, sub, lines} = useSongName(
    item.songId,
    item.songName,
    item.singerName,
  );
  const number = (
    <CustomText
      style={tw`text-[${designatedColor.ACCENT}] font-bold text-[28px]`}>
      {item.songNumber}
    </CustomText>
  );
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={tw`w-36 mr-2 p-3 rounded-xl bg-[${designatedColor.SURFACE}]`}>
      {onPressNumber ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`${item.songNumber} ${t('번호 크게 보기')}`}
          onPress={onPressNumber}>
          {number}
        </TouchableOpacity>
      ) : (
        number
      )}
      <CustomText
        numberOfLines={1}
        style={tw`text-[${designatedColor.TEXT}] font-bold text-[14px] mt-1`}>
        {title}
      </CustomText>
      <CustomText
        numberOfLines={lines}
        // 한 줄인 카드와 버튼 높이가 어긋나지 않게
        style={tw`text-[${designatedColor.TEXT_MUTED}] text-[12px] ${
          getLang() === 'ko' ? '' : 'min-h-[36px]'
        }`}>
        {sub}
      </CustomText>
      <CustomText
        numberOfLines={1}
        style={tw`text-[${designatedColor.SECONDARY}] text-[11px] mt-2`}>
        {tServer(item.reason ?? '') || (item.kept ? t('보관한 곡') : '')}
      </CustomText>
      {onAdd && (
        <TouchableOpacity
          onPress={added ? undefined : onAdd}
          accessibilityRole="button"
          accessibilityLabel={t('{songName} 보관함에 담기', {
            songName: title,
          })}
          accessibilityState={{disabled: !!added}}
          hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
          activeOpacity={0.8}
          style={tw`mt-2 py-1.5 rounded-lg items-center bg-[${
            added ? designatedColor.BACKGROUND_BLACK : designatedColor.ACCENT
          }]`}>
          <CustomText
            style={tw`text-[12px] font-bold text-[${
              added ? designatedColor.TEXT_MUTED : designatedColor.ON_ACCENT
            }]`}>
            {added ? t('✓ 담았어요') : t('+ 담기')}
          </CustomText>
        </TouchableOpacity>
      )}
      {(onToggleSung || onUnknown) && (
        <View
          testID="sing-unknown-row"
          // 다른 언어는 글자가 길어 한 줄에 둘이 안 들어간다
          style={tw`mt-2 ${getLang() === 'ko' ? 'flex-row' : 'gap-1'}`}>
          {onToggleSung && (
            <TouchableOpacity
              onPress={onToggleSung}
              accessibilityRole="button"
              accessibilityLabel={t('불렀어요')}
              hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
              activeOpacity={0.8}
              style={tw`${
                getLang() === 'ko' ? 'flex-1' : ''
              } py-1 rounded-lg items-center bg-[${
                sung ? designatedColor.ACCENT : designatedColor.BACKGROUND_BLACK
              }]`}>
              <CustomText
                numberOfLines={1}
                style={tw`text-[12px] font-bold text-[${
                  sung ? designatedColor.ON_ACCENT : designatedColor.TEXT_MUTED
                }]`}>
                {t('✓ 불렀어요')}
              </CustomText>
            </TouchableOpacity>
          )}
          {onUnknown && (
            <TouchableOpacity
              testID={`unknown-${item.songId}`}
              onPress={onUnknown}
              accessibilityRole="button"
              accessibilityLabel={t('몰라요')}
              hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
              activeOpacity={0.8}
              style={tw`${
                getLang() === 'ko' ? 'ml-2' : ''
              } px-1 py-1 items-center justify-center`}>
              <CustomText
                style={tw`text-[12px] text-[${designatedColor.TEXT_MUTED}]`}>
                {t('몰라요')}
              </CustomText>
            </TouchableOpacity>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
};

export {SingNowCard};
