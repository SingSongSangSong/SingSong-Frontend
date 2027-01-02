import React, {useCallback} from 'react';
import {TouchableOpacity, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {StackNavigationProp} from '@react-navigation/stack';
import {useQuery} from '@tanstack/react-query';
import tw from 'twrnc';
import CustomText from '../text/CustomText';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {getMyRoom} from '../../api/room-api';
import {PlaygroundStackParamList} from '../../types';
import {statusOf} from '../../utils/game';
import {logTrack} from '../../utils/amplitude';
import {t} from '../../i18n';

// 친구들과 곡을 같이 고르는 방. 열어 둔 방이 있으면 바로 들어간다.
const RoomCard = ({
  navigation,
}: {
  navigation: Pick<StackNavigationProp<PlaygroundStackParamList>, 'push'>;
}) => {
  const {data, error, refetch} = useQuery({
    queryKey: ['myRoom'],
    queryFn: getMyRoom,
    retry: false,
  });
  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch]),
  );

  // 옛 서버(404)거나 아직 모르면 자리를 만들지 않는다
  if (statusOf(error) === 404 || (data === undefined && !error)) {
    return null;
  }
  const title = data ? t('코노 방 열려 있어요') : t('코노 방');
  const sub = data
    ? t('코드 {code} · 눌러서 들어가기', {code: data.code})
    : t('친구는 설치 없이 들어와요. 곡도 같이 고르고 게임도 해요');

  return (
    <>
      <TouchableOpacity
        onPress={() => {
          logTrack('playground_tile_click', {name: 'room'});
          return data
            ? navigation.push(playgroundStackNavigations.PLAYGROUND_ROOM, data)
            : navigation.push(playgroundStackNavigations.PLAYGROUND_ROOM_START);
        }}
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${sub}`}
        activeOpacity={0.85}
        style={tw`mx-4 mt-3 rounded-[16px] p-4 flex-row items-center bg-[${designatedColor.SURFACE}]`}>
        <CustomText style={tw`text-[26px] mr-3`}>🎤</CustomText>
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
        <CustomText
          style={tw`text-[${designatedColor.TEXT_MUTED}] text-[18px]`}>
          ›
        </CustomText>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => {
          logTrack('playground_tile_click', {name: 'room'});
          navigation.push(playgroundStackNavigations.PLAYGROUND_ROOM_START);
        }}
        accessibilityRole="button"
        accessibilityLabel={t('코드로 들어가기')}
        style={tw`mx-4 min-h-[44px] justify-center items-end`}>
        <CustomText
          style={tw`text-[${designatedColor.TEXT_MUTED}] text-[14px]`}>
          {t('코드로 들어가기')}
        </CustomText>
      </TouchableOpacity>
    </>
  );
};

export default RoomCard;
