import React, {useEffect, useState} from 'react';
import {Linking, Modal, Pressable, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {designatedColor} from '../../constants';
import useKonoSongStore from '../../store/useKonoSongStore';
import {
  acceptKonoSong,
  dropKonoSongOffer,
  snoozeKonoSong,
} from '../../utils/konoSong';
import {policyUrl} from '../../utils/link';
import CustomText from '../text/CustomText';
import {t} from '../../i18n';

// 어느 화면에서 "불렀어요"를 눌러도 뜨도록 App에 하나만 둔다.
const KonoSongSheet = () => {
  const insets = useSafeAreaInsets();
  const offer = useKonoSongStore(state => state.offer);
  const [over14, setOver14] = useState(false);
  useEffect(() => setOver14(false), [offer]);
  const ready = !!offer && (offer.agreed || over14);
  const muted = tw`text-[${designatedColor.TEXT_MUTED}] text-[13px]`;

  return (
    <Modal
      transparent
      visible={offer !== null}
      animationType="slide"
      onRequestClose={dropKonoSongOffer}>
      <View style={tw`flex-1 justify-end`}>
        <Pressable
          testID="kono-song-backdrop"
          accessibilityRole="button"
          accessibilityLabel={t('띄우지 않고 닫기')}
          style={tw`absolute inset-0 bg-[${designatedColor.FIXED_BLACK}] bg-opacity-50`}
          onPress={dropKonoSongOffer}
        />
        <View
          style={[
            tw`bg-[${designatedColor.SURFACE}] px-6 pt-6`,
            {paddingBottom: 24 + insets.bottom},
          ]}>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[18px] mb-2`}>
            {t('이 노래를 코노 지도에 띄울까요?')}
          </CustomText>
          <CustomText style={tw`text-[${designatedColor.TEXT}] text-[15px]`}>
            {t(
              '{name} 위에 7일 동안 떠 있어요. 이름과 부른 시각은 보이지 않아요.',
              {name: offer?.kono.name ?? ''},
            )}
          </CustomText>
          {offer && !offer.agreed && (
            <View style={tw`mt-5`}>
              <CustomText
                style={tw`text-[${designatedColor.TEXT}] text-[13px] font-bold mb-1`}>
                {t('(선택) 위치정보 이용 동의')}
              </CustomText>
              <CustomText style={muted}>
                {t(
                  '코노 50m 안인지는 폰에서만 확인하고, 어느 코노였는지를 회원 정보와 함께 7일 동안 저장해요. 설정에서 언제든 끌 수 있고, 끄면 바로 지워요.',
                )}
              </CustomText>
              <TouchableOpacity
                testID="kono-song-terms"
                accessibilityRole="link"
                hitSlop={8}
                onPress={() => Linking.openURL(policyUrl('terms'))}>
                <CustomText style={[muted, tw`underline mt-2`]}>
                  {t('위치기반서비스 이용약관 보기')}
                </CustomText>
              </TouchableOpacity>
              <TouchableOpacity
                testID="kono-song-age"
                accessibilityRole="checkbox"
                accessibilityState={{checked: over14}}
                style={tw`flex-row items-center py-3 mt-1`}
                onPress={() => setOver14(v => !v)}>
                <View
                  style={[
                    tw`w-5 h-5 mr-2 rounded-[4px] border items-center justify-center`,
                    {
                      borderColor: over14
                        ? designatedColor.ACCENT
                        : designatedColor.LINE_STRONG,
                      backgroundColor: over14
                        ? designatedColor.ACCENT
                        : 'transparent',
                    },
                  ]}>
                  {over14 && (
                    <CustomText
                      style={tw`text-[${designatedColor.ON_ACCENT}] text-[12px]`}>
                      ✓
                    </CustomText>
                  )}
                </View>
                <CustomText
                  style={tw`text-[${designatedColor.TEXT}] text-[14px]`}>
                  {t('만 14세 이상이에요')}
                </CustomText>
              </TouchableOpacity>
            </View>
          )}
          <TouchableOpacity
            testID="kono-song-float"
            accessibilityRole="button"
            accessibilityState={{disabled: !ready}}
            disabled={!ready}
            style={[
              tw`bg-[${designatedColor.ACCENT}] py-3 mt-4`,
              !ready && tw`opacity-40`,
            ]}
            onPress={() => offer && acceptKonoSong(offer)}>
            <CustomText
              style={tw`text-[${designatedColor.ON_ACCENT}] text-center`}>
              {offer?.agreed ? t('띄우기') : t('동의하고 띄우기')}
            </CustomText>
          </TouchableOpacity>
          <TouchableOpacity
            testID="kono-song-snooze"
            accessibilityRole="button"
            style={tw`py-3 mt-1`}
            onPress={snoozeKonoSong}>
            <CustomText
              style={tw`text-[${designatedColor.TEXT_MUTED}] text-center`}>
              {t('오늘은 묻지 않기')}
            </CustomText>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default KonoSongSheet;
