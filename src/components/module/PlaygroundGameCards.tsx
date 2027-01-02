import React, {useCallback} from 'react';
import {useFocusEffect} from '@react-navigation/native';
import {
  FlatList,
  Image,
  ImageSourcePropType,
  Share,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import tw from 'twrnc';
import {useQuery, useQueryClient} from '@tanstack/react-query';
import {StackNavigationProp} from '@react-navigation/stack';
import CustomText from '../text/CustomText';
import {PlaylistCover} from './PlaylistCover';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {
  getQuizToday,
  getWeeklyPlaylist,
  getWeeklyPlaylists,
} from '../../api/game-api';
import usePartyStore from '../../store/usePartyStore';
import {playlistShareText, playlistTitle, statusOf} from '../../utils/game';
import {showToast} from '../../utils/toast';
import {logTrack} from '../../utils/amplitude';
import {PlaygroundStackParamList, WeeklyPlaylist} from '../../types';
import {loadSongNames} from '../../hooks/useSongName';
import {getLang, msg, t} from '../../i18n';

interface Props {
  navigation: StackNavigationProp<PlaygroundStackParamList>;
}

const Sep = () => <View style={tw`w-3`} />;
const nav = playgroundStackNavigations;

export const SectionTitle = ({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) => (
  <View style={tw`flex-row items-center justify-between px-4 mt-7 mb-3`}>
    <CustomText
      style={tw`text-[${designatedColor.TEXT}] text-[19px] font-bold`}>
      {title}
    </CustomText>
    {action ? (
      <TouchableOpacity
        onPress={onAction}
        accessibilityRole="button"
        accessibilityLabel={`${title} ${action}`}
        hitSlop={{top: 12, bottom: 12, left: 12, right: 12}}>
        <CustomText
          style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px]`}>
          {`${action} ›`}
        </CustomText>
      </TouchableOpacity>
    ) : null}
  </View>
);

const QUIZ = msg('노래 퀴즈');
// 3D 아이콘: Microsoft Fluent Emoji (MIT, assets/png/party/LICENSE)
const GAMES: {
  label: string;
  icon: ImageSourcePropType;
  screen: string;
  params?: object;
  name: string; // playground_tile_click
  solo?: boolean; // 혼자 놀기. 서버가 있어야 해서 옛 서버(퀴즈 404)면 숨긴다
}[] = [
  {
    label: msg('누가 먼저'),
    name: 'order',
    icon: require('../../assets/png/party/order.png'),
    screen: nav.PLAYGROUND_ROULETTE,
    params: {mode: 'order'},
  },
  {
    label: msg('노래 뽑기'),
    name: 'pick',
    icon: require('../../assets/png/party/pick.png'),
    screen: nav.PLAYGROUND_SONG_PICK,
  },
  {
    label: msg('벌칙 룰렛'),
    name: 'penalty',
    icon: require('../../assets/png/party/penalty.png'),
    screen: nav.PLAYGROUND_ROULETTE,
    params: {mode: 'penalty'},
  },
  {
    label: msg('사다리'),
    name: 'ladder',
    icon: require('../../assets/png/party/ladder.png'),
    screen: nav.PLAYGROUND_LADDER,
  },
  {
    label: msg('다음 곡 주제'),
    name: 'topic',
    icon: require('../../assets/png/party/topic.png'),
    screen: nav.PLAYGROUND_ROULETTE,
    params: {mode: 'topic'},
  },
  {
    label: msg('듀엣 짝꿍'),
    name: 'duet',
    icon: require('../../assets/png/party/duet.png'),
    screen: nav.PLAYGROUND_DUET,
  },
  {
    label: msg('최애 월드컵'),
    name: 'worldcup',
    icon: require('../../assets/png/party/worldcup.png'),
    screen: nav.PLAYGROUND_WORLDCUP_THEMES,
    solo: true,
  },
  {
    label: QUIZ,
    name: 'quiz',
    icon: require('../../assets/png/party/quiz.png'),
    screen: '',
    solo: true,
  },
];

const logTile = (name: string) => logTrack('playground_tile_click', {name});

const usePush =
  (navigation: Props['navigation']) => (name: string, params?: object) =>
    (navigation.push as (n: string, p?: object) => void)(name, params);

const Tile = ({
  game,
  width,
  onPress,
  disabled,
  sub,
}: {
  game: (typeof GAMES)[number];
  width: 'w-1/2' | 'w-1/4';
  onPress?: () => void;
  disabled?: boolean;
  sub?: string;
}) => (
  <TouchableOpacity
    onPress={
      onPress &&
      (() => {
        logTile(game.name);
        onPress();
      })
    }
    disabled={disabled}
    accessibilityState={disabled ? {disabled: true} : undefined}
    accessibilityRole="button"
    accessibilityLabel={t(game.label)}
    activeOpacity={0.8}
    style={tw`${width} items-center mb-4`}>
    <View
      style={tw`w-[60px] h-[60px] rounded-[20px] items-center justify-center bg-[${designatedColor.SURFACE}]`}>
      <Image source={game.icon} style={tw`w-[42px] h-[42px]`} />
    </View>
    <CustomText
      numberOfLines={2}
      style={tw`text-[${designatedColor.TEXT}] text-[13px] mt-2 px-1 text-center`}>
      {t(game.label)}
    </CustomText>
    {sub ? (
      <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] text-[11px]`}>
        {sub}
      </CustomText>
    ) : null}
  </TouchableOpacity>
);

// 혼자 놀기: 이번 주 플리 배너 · 월드컵·퀴즈
export const SoloGames = ({navigation}: Props) => {
  const qc = useQueryClient();
  const {width} = useWindowDimensions();
  // old servers 404 these routes; retries would only delay hiding the sections
  const quizQ = useQuery({
    queryKey: ['quizToday'],
    queryFn: getQuizToday,
    retry: false,
  });
  const listsQ = useQuery({
    queryKey: ['weeklyPlaylists'],
    queryFn: getWeeklyPlaylists,
    staleTime: 3600000, // 주 1회 바뀜
    retry: false,
  });

  const go = usePush(navigation);

  const korean = getLang() === 'ko';
  // 영어 제목이 없는 플리는 한국어 화면에만 보인다
  const playlists = (listsQ.data ?? []).filter(
    p => p.songCount > 0 && (korean || p.titleEn),
  );
  const oldServer = statusOf(quizQ.error) === 404;
  const quiz = quizQ.data;
  const quizDown = statusOf(quizQ.error) === 503;
  const goQuiz = () =>
    go(quiz?.finished ? nav.PLAYGROUND_QUIZ_RESULT : nav.PLAYGROUND_QUIZ);
  // a one-off network error would otherwise leave the tile dead until pull-to-refresh
  const onQuiz = quizDown
    ? undefined
    : quizQ.isError
    ? () => quizQ.refetch()
    : goQuiz;
  const quizSub = quizQ.isError
    ? t('잠시 후 다시')
    : quiz?.finished
    ? t('순위 보기')
    : quiz
    ? t('오늘 {correct}/5', {correct: quiz.correct})
    : '';

  const share = async (p: WeeklyPlaylist) => {
    try {
      const d = await qc.fetchQuery({
        queryKey: ['weeklyPlaylist', p.playlistId],
        queryFn: () => getWeeklyPlaylist(p.playlistId),
      });
      await loadSongNames(d.songs.map(s => s.songId));
      await Share.share({
        message: playlistShareText(playlistTitle(d), d.songs),
      });
    } catch {
      showToast(t('잠시 후 다시 시도해 주세요'));
    }
  };

  const bannerW = width - 32;
  const banner = ({item}: {item: WeeklyPlaylist}) => (
    <TouchableOpacity
      onPress={() => {
        logTile('playlist');
        go(nav.PLAYGROUND_PLAYLIST, {playlistId: item.playlistId});
      }}
      accessibilityRole="button"
      accessibilityLabel={t('{title} 플리 보기', {title: playlistTitle(item)})}
      activeOpacity={0.9}
      style={[
        tw`rounded-[24px] p-4 flex-row items-center bg-[${designatedColor.ACCENT}]`,
        {width: bannerW},
      ]}>
      <PlaylistCover covers={item.covers} size={104} />
      <View style={tw`flex-1 ml-4`}>
        <CustomText style={tw`text-[${designatedColor.ON_ACCENT}] text-[12px]`}>
          {t('이번 주 플리')}
        </CustomText>
        <CustomText
          numberOfLines={2}
          style={tw`text-[${designatedColor.ON_ACCENT}] text-[20px] font-bold mt-1`}>
          {playlistTitle(item)}
        </CustomText>
        <CustomText
          style={tw`text-[${designatedColor.ON_ACCENT}] text-[13px] mt-1`}>
          {t('{n}곡', {n: item.songCount})}
        </CustomText>
      </View>
      <TouchableOpacity
        onPress={() => share(item)}
        accessibilityRole="button"
        accessibilityLabel={t('{title} 공유', {title: playlistTitle(item)})}
        hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
        style={tw`self-start min-h-[36px] px-3 rounded-full justify-center bg-[${designatedColor.ON_ACCENT}]`}>
        <CustomText
          style={tw`text-[${designatedColor.ACCENT}] text-[13px] font-bold`}>
          {t('공유')}
        </CustomText>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  // 퀴즈 문제는 한국어로만 나온다
  const games = GAMES.filter(
    g => g.solo && !oldServer && (korean || g.label !== QUIZ),
  );

  return (
    <View>
      {playlists.length > 0 ? (
        <FlatList
          horizontal
          data={playlists}
          keyExtractor={p => String(p.playlistId)}
          renderItem={banner}
          ItemSeparatorComponent={Sep}
          showsHorizontalScrollIndicator={false}
          snapToInterval={bannerW + 12}
          decelerationRate="fast"
          contentContainerStyle={tw`px-4 pt-3`}
        />
      ) : null}
      {games.length > 0 ? (
        <View style={tw`flex-row px-2 mt-4`}>
          {games.map(g => {
            const isQuiz = g.label === QUIZ;
            return (
              <Tile
                key={g.label}
                game={g}
                width={games.length > 1 ? 'w-1/2' : 'w-1/4'}
                onPress={isQuiz ? onQuiz : () => go(g.screen, g.params)}
                disabled={isQuiz && quizDown}
                sub={isQuiz ? quizSub : undefined}
              />
            );
          })}
        </View>
      ) : null}
    </View>
  );
};

// 친구랑 노래방에서: 아이콘 6개 · 오늘 멤버
export const PartyGames = ({navigation}: Props) => {
  const members = usePartyStore(s => s.members);
  const expireIfStale = usePartyStore(s => s.expireIfStale);
  useFocusEffect(useCallback(() => expireIfStale(), [expireIfStale]));
  const go = usePush(navigation);
  const openMembers = () => {
    logTile('members');
    go(nav.PLAYGROUND_MEMBERS);
  };

  return (
    <View>
      <View style={tw`flex-row flex-wrap px-2`}>
        {GAMES.filter(g => !g.solo).map(g => (
          <Tile
            key={g.label}
            game={g}
            width="w-1/4"
            onPress={() => go(g.screen, g.params)}
          />
        ))}
      </View>

      <SectionTitle
        title={t('오늘 멤버')}
        action={members.length ? t('편집') : undefined}
        onAction={openMembers}
      />
      {members.length ? (
        <View style={tw`flex-row flex-wrap px-4`}>
          {members.map(m => (
            <View
              key={m}
              style={tw`min-h-[36px] px-4 rounded-full justify-center mr-2 mb-2 bg-[${designatedColor.SURFACE}]`}>
              <CustomText
                style={tw`text-[${designatedColor.TEXT}] text-[14px]`}>
                {m}
              </CustomText>
            </View>
          ))}
          <TouchableOpacity
            onPress={openMembers}
            accessibilityRole="button"
            accessibilityLabel={t('멤버 넣기')}
            style={tw`min-h-[36px] px-4 rounded-full justify-center mb-2 border border-[${designatedColor.TEXT_MUTED}]`}>
            <CustomText
              style={tw`text-[${designatedColor.TEXT_MUTED}] text-[14px]`}>
              +
            </CustomText>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity
          onPress={openMembers}
          accessibilityRole="button"
          accessibilityLabel={t('멤버 넣기')}
          activeOpacity={0.85}
          style={tw`mx-4 rounded-[16px] p-4 flex-row items-center bg-[${designatedColor.SURFACE}]`}>
          <CustomText style={tw`text-[26px] mr-3`}>🙌</CustomText>
          <View style={tw`flex-1`}>
            <CustomText
              style={tw`text-[${designatedColor.TEXT}] text-[15px] font-bold`}>
              {t('같이 온 사람 넣기')}
            </CustomText>
            <CustomText
              style={tw`text-[${designatedColor.TEXT_MUTED}] text-[12px] mt-1`}>
              {t('한 번 넣으면 룰렛·사다리·듀엣이 바로 돌아가요')}
            </CustomText>
          </View>
          <CustomText
            style={tw`text-[${designatedColor.TEXT_MUTED}] text-[18px]`}>
            ›
          </CustomText>
        </TouchableOpacity>
      )}
    </View>
  );
};
