import React from 'react';
import {
  Image,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import {useQuery} from '@tanstack/react-query';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {getWorldcupThemes} from '../../api/game-api';
import {PlaygroundStackParamList} from '../../types';
import {t} from '../../i18n';
import {tServer} from '../../i18n/server';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_WORLDCUP_THEMES
>;

function WorldcupThemeScreen({navigation, route}: Props) {
  const {data, isError, refetch} = useQuery({
    queryKey: ['worldcupThemes'],
    queryFn: getWorldcupThemes,
    staleTime: 3600000, // 1시간 캐시: 목록 한 번에 서버 쿼리 21개
  });

  return (
    <SafeAreaView style={tw`flex-1 bg-[${designatedColor.BACKGROUND}]`}>
      {isError ? (
        <View style={tw`flex-1 items-center justify-center`}>
          <CustomText style={tw`text-[${designatedColor.TEXT}] mb-3`}>
            {t('주제를 불러오지 못했어요')}
          </CustomText>
          <TouchableOpacity
            onPress={() => refetch()}
            activeOpacity={0.9}
            style={tw`bg-[${designatedColor.VIOLET}] px-6 py-2 rounded-[10px]`}>
            <CustomText style={tw`text-[${designatedColor.ON_ACCENT}]`}>
              {t('다시 시도')}
            </CustomText>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={tw`px-4 pb-6 flex-row flex-wrap justify-between`}>
          {data?.map(theme => (
            <TouchableOpacity
              key={theme.key}
              onPress={() =>
                navigation.navigate(
                  playgroundStackNavigations.PLAYGROUND_WORLDCUP,
                  {theme: theme.key},
                )
              }
              activeOpacity={0.8}
              style={tw`w-[48%] bg-[${designatedColor.SURFACE}] rounded-[12px] p-3 mt-3 items-center`}>
              {theme.cover ? (
                <Image
                  source={{uri: theme.cover}}
                  style={tw`w-full aspect-square rounded-[10px]`}
                />
              ) : null}
              <CustomText
                style={tw`text-[${designatedColor.TEXT}] font-bold mt-2`}>
                {tServer(theme.name)}
              </CustomText>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

export default WorldcupThemeScreen;
