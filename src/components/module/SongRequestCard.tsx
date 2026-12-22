import React, {useCallback} from 'react';
import {TouchableOpacity, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useQuery} from '@tanstack/react-query';
import tw from 'twrnc';
import CustomText from '../text/CustomText';
import {designatedColor} from '../../constants';
import {getSongRequests} from '../../api/songRequest-api';
import {statusOf} from '../../utils/game';
import {requestCount} from '../../utils/songRequest';

// 놀이터 맨 위: 친구가 웹에서 보낸 신청곡 수. 누르면 신청곡 화면.
const SongRequestCard = ({onPress}: {onPress: () => void}) => {
  const {data, error, refetch} = useQuery({
    queryKey: ['songRequests'],
    queryFn: getSongRequests,
    retry: false,
  });
  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch]),
  );

  // 옛 서버(404)거나 아직 모르면 자리를 만들지 않는다
  if (statusOf(error) === 404 || (!data && !error)) {
    return null;
  }
  const count = requestCount(data?.songs ?? []);
  const title =
    data?.link === null
      ? '친구에게 신청곡 받기'
      : count
      ? `받은 신청곡 ${count}`
      : '신청곡';
  const sub =
    data?.link === null
      ? '설치 없이 링크로 곡을 보내 줘요'
      : data?.link && !data.link.isOpen
      ? '신청 받기가 꺼져 있어요'
      : count
      ? '친구들이 불러 달래요'
      : data
      ? '아직 신청곡이 없어요'
      : '눌러서 다시 불러오기';

  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${sub}`}
      activeOpacity={0.85}
      style={tw`mx-4 mt-3 rounded-[16px] p-4 flex-row items-center bg-[${designatedColor.SURFACE}]`}>
      <CustomText style={tw`text-[26px] mr-3`}>💌</CustomText>
      <View style={tw`flex-1`}>
        <CustomText
          style={tw`text-[${designatedColor.TEXT}] text-[15px] font-bold`}>
          {title}
        </CustomText>
        <CustomText
          style={tw`text-[${designatedColor.TEXT_MUTED}] text-[12px] mt-1`}>
          {sub}
        </CustomText>
      </View>
      <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] text-[18px]`}>
        ›
      </CustomText>
    </TouchableOpacity>
  );
};

export default SongRequestCard;
