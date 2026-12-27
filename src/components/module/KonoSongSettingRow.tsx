import React from 'react';
import {Alert, Switch, View} from 'react-native';
import {useQuery} from '@tanstack/react-query';
import tw from 'twrnc';
import {designatedColor} from '../../constants';
import {getLocationConsent, putLocationConsent} from '../../api/kono-api';
import queryClient from '../../api/queryClient';
import {showToast} from '../../utils/toast';
import CustomText from '../text/CustomText';
import {t} from '../../i18n';

const withdraw = async () => {
  try {
    await putLocationConsent(false);
    queryClient.setQueryData(['locationConsent'], false);
    queryClient.invalidateQueries({queryKey: ['konoSongs']});
    showToast(t('띄운 노래를 모두 지웠어요'));
  } catch {
    showToast(t('잠시 후 다시 시도해 주세요'));
  }
};

// 위치정보 이용 동의를 철회하는 자리. 동의한 회원에게만 보이고, 켜는 것은 코노에서 묻는 창이 한다.
const KonoSongSettingRow = ({isGuest}: {isGuest?: boolean}) => {
  const {data: agreed} = useQuery({
    queryKey: ['locationConsent'],
    queryFn: getLocationConsent,
    enabled: isGuest === false,
  });
  if (!agreed) {
    return null;
  }
  return (
    <View style={tw`w-full flex-row justify-between items-center py-3 px-2`}>
      <CustomText style={tw`flex-1 mr-3 text-[${designatedColor.TEXT}]`}>
        {t('코노 지도에 노래 띄우기')}
      </CustomText>
      <Switch
        testID="kono-song-switch"
        accessibilityLabel={t('코노 지도에 노래 띄우기')}
        value
        onValueChange={() =>
          Alert.alert(
            t('위치정보 이용 동의를 끌까요?'),
            t('지도에 띄운 노래도 모두 지워져요.'),
            [
              {text: t('취소'), style: 'cancel'},
              {text: t('끄기'), style: 'destructive', onPress: withdraw},
            ],
          )
        }
        trackColor={{
          false: designatedColor.LINE_STRONG,
          true: designatedColor.ACCENT,
        }}
      />
    </View>
  );
};

export default KonoSongSettingRow;
