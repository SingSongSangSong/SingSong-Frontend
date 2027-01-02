import React from 'react';
import {TouchableOpacity, View} from 'react-native';
import {StackNavigationProp} from '@react-navigation/stack';
import tw from 'twrnc';
import CustomText from '../text/CustomText';
import {MbtiFigure} from './MbtiFigure';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import useMbtiStore, {savedCode} from '../../store/useMbtiStore';
import {PlaygroundStackParamList} from '../../types';
import {logTrack} from '../../utils/amplitude';
import {TYPE_NAME} from '../../utils/mbti';
import SingsongIcon from '../../assets/svg/singsong.svg';
import SangsongIcon from '../../assets/svg/sangsong.svg';
import {t} from '../../i18n';

// 놀이터 맨 위: 검사 전이면 초대, 검사했으면 저장된 내 유형
const MbtiCard = ({
  navigation,
}: {
  navigation: Pick<StackNavigationProp<PlaygroundStackParamList>, 'push'>;
}) => {
  const code = useMbtiStore(savedCode);
  const title = code ? t('내 유형 {code}', {code}) : t('노래방 MBTI');
  const lines = code
    ? [t(TYPE_NAME[code]), t('다시 보기')]
    : [`${t('1분')} · ${t('12문제')}`];

  return (
    <TouchableOpacity
      onPress={() => {
        logTrack('playground_tile_click', {name: 'mbti'});
        navigation.push(
          code
            ? playgroundStackNavigations.PLAYGROUND_MBTI_RESULT
            : playgroundStackNavigations.PLAYGROUND_MBTI,
        );
      }}
      accessibilityRole="button"
      accessibilityLabel={[title, ...lines].join(', ')}
      activeOpacity={0.85}
      style={tw`mx-4 rounded-[24px] p-4 flex-row items-center bg-[${designatedColor.SURFACE}]`}>
      {code ? (
        <MbtiFigure code={code} size={72} />
      ) : (
        <View style={tw`flex-row`}>
          <SingsongIcon width={48} height={48} />
          <SangsongIcon width={48} height={48} />
        </View>
      )}
      <View style={tw`flex-1 ml-4`}>
        <CustomText
          style={tw`text-[${designatedColor.TEXT}] text-[18px] font-bold`}>
          {title}
        </CustomText>
        {lines.map(line => (
          <CustomText
            key={line}
            style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px] mt-1`}>
            {line}
          </CustomText>
        ))}
      </View>
      <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] text-[18px]`}>
        ›
      </CustomText>
    </TouchableOpacity>
  );
};

export default MbtiCard;
