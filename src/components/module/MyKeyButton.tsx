import React, {useEffect, useRef, useState} from 'react';
import {Modal, Pressable, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {designatedColor} from '../../constants';
import {putMyKey} from '../../api/sung-api';
import queryClient from '../../api/queryClient';
import {keyLabel} from '../../utils/sung';
import {requireLogin} from '../../utils/requireLogin';
import {showToast} from '../../utils/toast';
import CustomText from '../text/CustomText';
import {t} from '../../i18n';

const ROWS = [[-6, -5, -4, -3, -2, -1], [0], [1, 2, 3, 4, 5, 6]];

type Props = {songId: number; songName: string; myKey: number | null};

// 내 키 칩. 누르면 고르는 창이 뜬다. useSing처럼 먼저 바꾸고 서버에 보낸다.
const MyKeyButton = ({songId, songName, myKey}: Props) => {
  const insets = useSafeAreaInsets();
  const [key, setKey] = useState(myKey);
  const [open, setOpen] = useState(false);
  const busy = useRef(false);
  useEffect(() => setKey(myKey), [myKey]);

  const save = async (next: number | null) => {
    setOpen(false);
    if (busy.current || next === key) {
      return;
    }
    busy.current = true;
    const prev = key;
    setKey(next);
    try {
      await putMyKey(songId, next);
      queryClient.invalidateQueries({queryKey: ['sungSongs']});
    } catch {
      setKey(prev);
      showToast(t('잠시 후 다시 시도해 주세요'));
    } finally {
      busy.current = false;
    }
  };

  return (
    <>
      <TouchableOpacity
        onPress={async () => {
          if (await requireLogin('my_key')) {
            setOpen(true);
          }
        }}
        accessibilityRole="button"
        accessibilityLabel={
          key === null
            ? t('{songName} 내 키 적기', {songName})
            : t('{songName} 내 키 {key}', {songName, key: keyLabel(key)})
        }
        hitSlop={{top: 10, bottom: 10, left: 6, right: 6}}
        activeOpacity={0.8}
        style={tw`px-3 py-1.5 rounded-full bg-[${designatedColor.SURFACE}]`}>
        <CustomText
          style={tw`text-[12px] font-bold text-[${
            key === null ? designatedColor.TEXT_MUTED : designatedColor.ACCENT
          }]`}>
          {key === null ? t('키 적기') : key === 0 ? t('원키') : t('키 {key}', {key: keyLabel(key)})}
        </CustomText>
      </TouchableOpacity>
      <Modal
        transparent
        visible={open}
        animationType="slide"
        onRequestClose={() => setOpen(false)}>
        <View style={tw`flex-1 justify-end`}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('닫기')}
            style={tw`absolute inset-0 bg-[${designatedColor.FIXED_BLACK}] bg-opacity-50`}
            onPress={() => setOpen(false)}
          />
          <View
            style={[
              tw`bg-[${designatedColor.BG}] px-5 pt-6 rounded-t-xl`,
              {paddingBottom: 24 + insets.bottom},
            ]}>
            <CustomText
              numberOfLines={1}
              style={tw`text-[${designatedColor.TEXT}] text-[18px] font-bold`}>
              {songName}
            </CustomText>
            <CustomText
              style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px] mt-1 mb-4`}>
              {t('부를 때 맞춘 키를 골라 두세요. 나만 볼 수 있어요.')}
            </CustomText>
            {ROWS.map(row => (
              <View key={row[0]} style={tw`flex-row mb-2`}>
                {row.map(k => (
                  <TouchableOpacity
                    key={k}
                    onPress={() => save(k)}
                    accessibilityRole="button"
                    accessibilityLabel={k === 0 ? t('원키') : t('키 {key}', {key: keyLabel(k)})}
                    accessibilityState={{selected: k === key}}
                    activeOpacity={0.8}
                    style={tw`flex-1 mx-0.5 min-h-[44px] rounded-[12px] items-center justify-center bg-[${
                      k === key
                        ? designatedColor.ACCENT
                        : designatedColor.SURFACE
                    }]`}>
                    <CustomText
                      style={tw`font-bold text-[${
                        k === key
                          ? designatedColor.ON_ACCENT
                          : designatedColor.TEXT
                      }]`}>
                      {keyLabel(k)}
                    </CustomText>
                  </TouchableOpacity>
                ))}
              </View>
            ))}
            {key !== null && (
              <TouchableOpacity
                onPress={() => save(null)}
                accessibilityRole="button"
                accessibilityLabel={t('내 키 지우기')}
                style={tw`py-3 items-center`}>
                <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}]`}>
                  {t('지우기')}
                </CustomText>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
};

export {MyKeyButton};
