import React, {useRef} from 'react';
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import {useQuery} from '@tanstack/react-query';
import {captureRef} from 'react-native-view-shot';
import Share from 'react-native-share';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {
  designatedColor,
  mainTabNavigations,
  playgroundStackNavigations,
} from '../../constants';
import WhiteLogoIcon from '../../assets/svg/whiteLogo.svg';
import {getMyCard} from '../../api/card-api';
import useGuestLogin from '../../hooks/useGuestLogin';
import {PlaygroundStackParamList} from '../../types';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_MY_CARD
>;

function MyCardScreen({navigation}: Props) {
  const {isGuest, goLogin} = useGuestLogin();
  const cardRef = useRef<React.ElementRef<typeof View>>(null);
  const {data, isError, isLoading, refetch} = useQuery({
    queryKey: ['myCard'],
    queryFn: getMyCard,
    enabled: isGuest === false,
  });

  const share = async () => {
    try {
      const url = await captureRef(cardRef, {format: 'png', quality: 1});
      await Share.open({url});
    } catch (e: any) {
      // 사용자가 공유 시트를 닫은 경우는 오류가 아니다.
      if (!/did not share|cancel/i.test(String(e?.message))) {
        Alert.alert('공유하지 못했어요');
      }
    }
  };

  const button = (label: string, onPress: () => void, primary?: boolean) => (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      activeOpacity={0.8}
      style={tw`min-h-[48px] items-center justify-center rounded-[14px] px-4 mt-4 bg-[${
        primary ? designatedColor.SECONDARY : designatedColor.SURFACE
      }]`}>
      <CustomText
        style={tw`font-bold text-[${
          primary ? designatedColor.ON_ACCENT : designatedColor.TEXT
        }]`}>
        {label}
      </CustomText>
    </TouchableOpacity>
  );
  const message = (text: string) => (
    <CustomText style={tw`text-[${designatedColor.TEXT}] text-center mt-10`}>
      {text}
    </CustomText>
  );
  const label = (text: string) => (
    <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] mt-5 mb-1`}>
      {text}
    </CustomText>
  );

  let body: React.ReactNode = (
    <ActivityIndicator
      style={tw`mt-10`}
      size="large"
      color={designatedColor.VIOLET}
    />
  );
  if (isGuest) {
    body = (
      <>
        {message('로그인하면 내 노래방 카드를 만들 수 있어요')}
        {button('로그인', goLogin, true)}
      </>
    );
  } else if (isError) {
    body = (
      <>
        {message('카드를 불러오지 못했어요')}
        {button('다시 시도', () => refetch())}
      </>
    );
  } else if (data && !data.ready) {
    body = (
      <>
        {message(
          "보관함에 곡을 담거나 노래방에서 '불렀어요'를 누르면 카드가 만들어져요",
        )}
        {button('탐색하러 가기', () =>
          navigation.getParent()?.navigate(mainTabNavigations.SEARCH),
        )}
      </>
    );
  } else if (data && !isLoading) {
    body = (
      <>
        <View
          ref={cardRef}
          collapsable={false}
          style={tw`bg-[${designatedColor.SURFACE}] rounded-[24px] p-6 border-2 border-[${designatedColor.SECONDARY}]`}>
          <View style={tw`flex-row items-center mb-4`}>
            <WhiteLogoIcon width={54} height={38} />
            <CustomText
              style={tw`text-[${designatedColor.TEXT_MUTED}] font-bold ml-2`}>
              싱송생송 · 내 노래방 카드
            </CustomText>
          </View>
          <CustomText
            style={tw`text-[${designatedColor.ACCENT}] text-[26px] font-bold`}>
            {data.nickname}
          </CustomText>
          <CustomText style={tw`text-[${designatedColor.TEXT}] mt-2`}>
            {data.oneLine}
          </CustomText>
          {data.genres.length > 0 && (
            <>
              {label('많이 고른 장르')}
              {data.genres.map(g => (
                <CustomText
                  key={g.name}
                  style={tw`text-[${designatedColor.TEXT}] text-[16px]`}>
                  {`${g.name} ${Math.round(g.ratio * 100)}%`}
                </CustomText>
              ))}
            </>
          )}
          {label('자주 고른 가수')}
          {data.artists.map(a => (
            <CustomText key={a} style={tw`text-[${designatedColor.TEXT}]`}>
              {a}
            </CustomText>
          ))}
          {label('대표곡')}
          {data.topSongs.map((s, i) => (
            <CustomText
              key={s.songId}
              style={tw`text-[${designatedColor.TEXT}]`}>
              {`${i + 1}. `}
              {s.songName}
              {` - ${s.singerName}`}
            </CustomText>
          ))}
          <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] mt-5`}>
            {`불렀어요 ${data.sungCount}곡 · 보관함 ${data.keptCount}곡`}
          </CustomText>
          <CustomText
            style={tw`text-[${designatedColor.SECONDARY}] font-bold text-right mt-3`}>
            싱송생송
          </CustomText>
        </View>
        {button('이미지로 공유하기', share, true)}
      </>
    );
  }

  return (
    <SafeAreaView style={tw`flex-1 bg-[${designatedColor.BACKGROUND}]`}>
      <ScrollView contentContainerStyle={tw`px-4 pb-8 pt-4`}>{body}</ScrollView>
    </SafeAreaView>
  );
}

export default MyCardScreen;
