import React, {useEffect, useState} from 'react';
import {Image, ScrollView, View} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import {useQuery} from '@tanstack/react-query';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {NeedMembers, PartyButton} from '../../components/module/PartyButton';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import usePartyStore from '../../store/usePartyStore';
import {getPick} from '../../api/pick-api';
import {pairUp, shuffle} from '../../utils/party';
import {logButtonClick, logPageView} from '../../utils';
import {PickSong, PlaygroundStackParamList} from '../../types';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_DUET
>;

function DuetScreen({navigation, route}: Props) {
  const members = usePartyStore(s => s.members);
  const [pairs, setPairs] = useState<{who: string[]; song?: PickSong}[]>([]);
  const {data, isError, isLoading} = useQuery({
    queryKey: ['pick', 'duet', 'any'],
    queryFn: () => getPick('duet', 'any'),
    staleTime: 600000,
  });

  useEffect(() => {
    logPageView(route.name);
  }, []);

  const draw = () => {
    logButtonClick('duet_pair');
    const songs = shuffle(data ?? [], Math.random);
    setPairs(
      pairUp(members, Math.random).map((who, i) => ({
        who,
        song: songs.length ? songs[i % songs.length] : undefined,
      })),
    );
  };

  return (
    <ScrollView
      style={tw`flex-1 bg-[${designatedColor.BACKGROUND}]`}
      contentContainerStyle={tw`px-4 pb-12`}>
      <CustomText
        style={tw`text-[${designatedColor.TEXT}] text-[24px] font-bold mt-4`}>
        듀엣 짝꿍
      </CustomText>
      <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] mt-1`}>
        랜덤으로 짝 짓고, 같이 부를 듀엣곡까지
      </CustomText>
      {members.length < 2 ? (
        <NeedMembers
          onAdd={() =>
            navigation.push(playgroundStackNavigations.PLAYGROUND_MEMBERS)
          }
        />
      ) : (
        <>
          {pairs.map(({who, song}) => (
            <View
              key={who.join()}
              style={tw`mt-4 rounded-[20px] p-4 bg-[${designatedColor.SURFACE}]`}>
              <CustomText
                style={tw`text-[${designatedColor.ACCENT}] text-[20px] font-bold`}>
                {who.join(' & ')}
              </CustomText>
              {song ? (
                <View style={tw`flex-row items-center mt-3`}>
                  {song.album ? (
                    <Image
                      source={{uri: song.album}}
                      style={tw`w-[52px] h-[52px] rounded-[10px] mr-3`}
                    />
                  ) : null}
                  <View style={tw`flex-1`}>
                    <CustomText
                      numberOfLines={1}
                      style={tw`text-[${designatedColor.TEXT}] text-[16px] font-bold`}>
                      {song.songName}
                    </CustomText>
                    <CustomText
                      numberOfLines={1}
                      style={tw`text-[${designatedColor.TEXT_MUTED}]`}>
                      {`${song.singerName} · TJ ${song.songNumber}`}
                    </CustomText>
                  </View>
                </View>
              ) : isError ? (
                <CustomText
                  style={tw`text-[${designatedColor.TEXT_MUTED}] mt-2`}>
                  듀엣곡을 불러오지 못했어요
                </CustomText>
              ) : null}
            </View>
          ))}
          <PartyButton
            label={pairs.length ? '다시 섞기' : '짝 정하기'}
            onPress={draw}
            primary
            disabled={isLoading}
          />
        </>
      )}
    </ScrollView>
  );
}

export default DuetScreen;
