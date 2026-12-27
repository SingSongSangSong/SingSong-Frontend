import React, {useState} from 'react';
import {TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import * as amplitude from '@amplitude/analytics-react-native';
import CustomText from '../../text/CustomText';
import {designatedColor} from '../../../constants';
import {putAiFeedback} from '../../../api/song-api';
import {t} from '../../../i18n';
import LikeIcon from '../../../assets/svg/like.svg';
import FilledLikeIcon from '../../../assets/svg/filledLike.svg';
import DislikeIcon from '../../../assets/svg/dislike.svg';
import FilledDislikeIcon from '../../../assets/svg/filledDislike.svg';

// AI 답이 좋았는지 한 번 눌러 남긴다. 저장이 실패해도 화면은 그대로 둔다(묻는 쪽은 우리다)
export const AiFeedbackRow = ({logId}: {logId: number}) => {
  const [good, setGood] = useState<boolean | null>(null);

  const choose = (v: boolean) => {
    if (v === good) {
      return;
    }
    setGood(v);
    amplitude.track('ai_result_feedback', {good: v});
    putAiFeedback(logId, v).catch(() => {});
  };

  const button = (v: boolean) => {
    const selected = good === v;
    const Icon = v
      ? selected
        ? FilledLikeIcon
        : LikeIcon
      : selected
      ? FilledDislikeIcon
      : DislikeIcon;
    return (
      <TouchableOpacity
        testID={v ? 'ai-feedback-good' : 'ai-feedback-bad'}
        accessibilityRole="button"
        accessibilityLabel={v ? t('좋았어요') : t('별로예요')}
        accessibilityState={{selected}}
        onPress={() => choose(v)}
        hitSlop={8}
        style={tw`ml-2 px-3.5 py-2 rounded-full bg-[${designatedColor.SURFACE}]`}>
        <Icon color={designatedColor.ACCENT} width={18} height={18} />
      </TouchableOpacity>
    );
  };

  return (
    <View style={tw`flex-row items-center justify-between mt-3`}>
      <CustomText
        style={tw`flex-1 text-[13px] text-[${designatedColor.TEXT_MUTED}]`}>
        {good === null ? t('이 추천 어땠어요?') : t('알려줘서 고마워요')}
      </CustomText>
      {button(true)}
      {button(false)}
    </View>
  );
};
