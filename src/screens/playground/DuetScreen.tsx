import React, {useState} from 'react';
import {Image, ScrollView, Share, TouchableOpacity, View} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import {useQuery} from '@tanstack/react-query';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {NeedMembers, PartyButton} from '../../components/module/PartyButton';
import {INK, SLICES} from '../../components/module/Wheel';
import RefreshIcon from '../../assets/svg/refresh.svg';
import {
  STORE_LINK,
  designatedColor,
  playgroundStackNavigations,
} from '../../constants';
import usePartyStore from '../../store/usePartyStore';
import {getPick} from '../../api/pick-api';
import {pairUp, shuffle} from '../../utils/party';
import {logButtonClick} from '../../utils';
import {PickSong, PlaygroundStackParamList} from '../../types';
import {SongName, shownSong} from '../../hooks/useSongName';
import {t} from '../../i18n';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_DUET
>;
type Team = {who: string[]; song?: PickSong};

const shareText = (teams: Team[]) =>
  [t('오늘의 듀엣 짝꿍 (싱송생송)')]
    .concat(
      teams.map(({who, song}, i) => {
        const team = `${t('{n}팀', {n: i + 1})} ${who.join(' & ')}`;
        if (!song) {
          return team;
        }
        const {title, singer} = shownSong(
          song.songId,
          song.songName,
          song.singerName,
        );
        return `${team} — ${title} (${singer}) TJ ${song.songNumber}`;
      }),
    )
    .concat(STORE_LINK)
    .join('\n');

const Chip = ({name, color}: {name: string; color: string}) => (
  <View style={tw`min-h-[34px] px-3 rounded-full justify-center bg-[${color}]`}>
    <CustomText style={tw`text-[${INK}] text-[14px] font-bold`}>
      {name}
    </CustomText>
  </View>
);

function DuetScreen({navigation, route}: Props) {
  const members = usePartyStore(s => s.members);
  const [teams, setTeams] = useState<Team[]>([]);
  const {data, isError, isLoading} = useQuery({
    queryKey: ['pick', 'duet', 'any'],
    queryFn: () => getPick('duet', 'any'),
    staleTime: 600000,
  });
  const songs = data ?? [];

  const draw = () => {
    logButtonClick('duet_pair');
    const s = shuffle(songs, Math.random);
    setTeams(
      pairUp(members, Math.random).map((who, i) => ({
        who,
        song: s.length ? s[i % s.length] : undefined,
      })),
    );
  };

  // 다른 팀과 안 겹치는 곡으로; 곡이 모자라면 지금 곡만 피함
  const swap = (i: number) =>
    setTeams(ts => {
      const used = new Set(ts.map(({song}) => song?.songId));
      const free = songs.filter(s => !used.has(s.songId));
      const pool = free.length
        ? free
        : songs.filter(s => s.songId !== ts[i].song?.songId);
      if (!pool.length) {
        return ts;
      }
      const next = pool[Math.floor(Math.random() * pool.length)];
      return ts.map((team, j) => (j === i ? {...team, song: next} : team));
    });

  const share = () => Share.share({message: shareText(teams)}).catch(() => {});

  const color = (name: string) =>
    SLICES[Math.max(0, members.indexOf(name)) % SLICES.length];

  return (
    <ScrollView
      style={tw`flex-1 bg-[${designatedColor.BACKGROUND}]`}
      contentContainerStyle={tw`px-4 pb-12`}>
      <CustomText
        style={tw`text-[${designatedColor.TEXT}] text-[24px] font-bold mt-4`}>
        {t('듀엣 짝꿍')}
      </CustomText>
      <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] mt-1`}>
        {t('짝 정하고, 같이 부를 곡까지 한 번에')}
      </CustomText>
      {members.length < 2 ? (
        <NeedMembers
          onAdd={() =>
            navigation.push(playgroundStackNavigations.PLAYGROUND_MEMBERS)
          }
        />
      ) : teams.length === 0 ? (
        <>
          <View style={tw`flex-row flex-wrap mt-5`}>
            {members.map(m => (
              <View key={m} style={tw`mr-2 mb-2`}>
                <Chip name={m} color={color(m)} />
              </View>
            ))}
          </View>
          <View
            style={tw`mt-3 h-[200px] rounded-[20px] items-center justify-center border border-dashed border-[${designatedColor.TEXT_MUTED}]`}>
            <Image
              source={require('../../assets/png/party/duet.png')}
              style={tw`w-[64px] h-[64px]`}
            />
            <CustomText
              style={tw`text-[${designatedColor.TEXT_MUTED}] text-[14px] mt-3`}>
              {t('버튼을 누르면 짝이 섞여요')}
            </CustomText>
          </View>
          <PartyButton
            label={t('짝 정하기')}
            onPress={draw}
            primary
            disabled={isLoading}
          />
        </>
      ) : (
        <>
          {teams.map(({who, song}, i) => (
            <View key={who.join()} style={tw`mt-5`}>
              <CustomText
                style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px] mb-2`}>
                {t('{n}팀', {n: i + 1})}
              </CustomText>
              <View
                style={tw`rounded-[20px] p-4 bg-[${designatedColor.SURFACE}]`}>
                <View style={tw`flex-row items-center flex-wrap`}>
                  {who.map((m, k) => (
                    <View key={m} style={tw`flex-row items-center`}>
                      {k > 0 ? (
                        <CustomText style={tw`text-[#ED93B1] text-[16px] mx-2`}>
                          ♥
                        </CustomText>
                      ) : null}
                      <Chip name={m} color={color(m)} />
                    </View>
                  ))}
                  {songs.length > 1 ? (
                    <TouchableOpacity
                      onPress={() => swap(i)}
                      accessibilityRole="button"
                      accessibilityLabel={t('{n}팀 곡 바꾸기', {n: i + 1})}
                      hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
                      style={tw`ml-auto flex-row items-center`}>
                      <RefreshIcon width={14} height={14} />
                      <CustomText
                        style={tw`text-[${designatedColor.TEXT_MUTED}] text-[12px] ml-1`}>
                        {t('곡 바꾸기')}
                      </CustomText>
                    </TouchableOpacity>
                  ) : null}
                </View>
                {song ? (
                  <View style={tw`flex-row items-center mt-4`}>
                    {song.album ? (
                      <Image
                        source={{uri: song.album}}
                        style={tw`w-[52px] h-[52px] rounded-[12px] mr-3`}
                      />
                    ) : null}
                    <View style={tw`flex-1 mr-2`}>
                      <SongName song={song}>
                        {({title, sub, lines}) => (
                          <>
                            <CustomText
                              numberOfLines={1}
                              style={tw`text-[${designatedColor.TEXT}] text-[16px] font-bold`}>
                              {title}
                            </CustomText>
                            <CustomText
                              numberOfLines={lines}
                              style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px] mt-0.5`}>
                              {sub}
                            </CustomText>
                          </>
                        )}
                      </SongName>
                    </View>
                    <View
                      style={tw`px-3 py-1 rounded-full bg-[${designatedColor.BACKGROUND}]`}>
                      <CustomText
                        style={tw`text-[${designatedColor.ACCENT}] text-[12px] font-bold`}>
                        {`TJ ${song.songNumber}`}
                      </CustomText>
                    </View>
                  </View>
                ) : isError ? (
                  <CustomText
                    style={tw`text-[${designatedColor.TEXT_MUTED}] mt-3`}>
                    {t('듀엣곡을 불러오지 못했어요')}
                  </CustomText>
                ) : null}
              </View>
            </View>
          ))}
          <View style={tw`flex-row mt-2`}>
            <View style={tw`flex-1 mr-2`}>
              <PartyButton label={t('다시 섞기')} onPress={draw} primary />
            </View>
            <View style={tw`flex-1`}>
              <PartyButton label={t('결과 공유')} onPress={share} />
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );
}

export default DuetScreen;
