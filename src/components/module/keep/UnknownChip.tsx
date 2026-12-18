import React from 'react';
import {TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import {useQuery} from '@tanstack/react-query';
import {designatedColor} from '../../../constants';
import {getUnknownSongs} from '../../../api/unknown-api';
import useGuestLogin from '../../../hooks/useGuestLogin';
import CustomText from '../../text/CustomText';

// 몰라요로 표시한 곡이 있을 때만 보이는 칩. 게스트는 보이지도 부르지도 않는다.
const UnknownChip = ({onPress}: {onPress: () => void}) => {
  const {isGuest} = useGuestLogin();
  const {data} = useQuery({
    queryKey: ['unknownSongs'],
    queryFn: getUnknownSongs,
    enabled: isGuest === false,
  });
  if (isGuest !== false || !data?.length) {
    return null;
  }
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`몰라요 ${data.length}곡 보기`}
      hitSlop={{top: 6, bottom: 6, left: 4, right: 4}}
      activeOpacity={0.8}
      style={tw`ml-2 px-3 py-2 rounded-full border border-[${designatedColor.GRAY5}]`}>
      <CustomText style={tw`text-[13px] text-[${designatedColor.TEXT_MUTED}]`}>
        몰라요 {data.length}
      </CustomText>
    </TouchableOpacity>
  );
};

export {UnknownChip};
