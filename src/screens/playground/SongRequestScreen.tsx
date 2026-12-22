import React, {useCallback, useLayoutEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Share,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useQuery, useQueryClient} from '@tanstack/react-query';
import {StackScreenProps} from '@react-navigation/stack';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {PartyButton} from '../../components/module/PartyButton';
import SongRequestSheet, {
  PickedRequest,
  RequestMenu,
  RequestQr,
  RequestSettings,
} from '../../components/message/SongRequestSheet';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {
  clearSongRequestBlocks,
  clearSongRequests,
  doneSongRequest,
  getSongRequests,
  putSongRequestLink,
  reportSongRequest,
  rotateSongRequestLink,
} from '../../api/songRequest-api';
import {postSing} from '../../api/explore-api';
import useGuestLogin from '../../hooks/useGuestLogin';
import useMemberStore from '../../store/useMemberStore';
import {
  PlaygroundStackParamList,
  RequestedSong,
  SongRequestLink,
  SongRequests,
} from '../../types';
import {logButtonClick, showToast} from '../../utils';
import {addKeep} from '../../utils/keepActions';
import {
  defaultRequestName,
  requestCount,
  requesterText,
  requestShareText,
} from '../../utils/songRequest';

const KEY = ['songRequests'];
const RETRY = '잠시 후 다시 시도해 주세요';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_SONG_REQUESTS
>;

type Sheet =
  | {kind: 'menu'; song: RequestedSong}
  | {kind: 'pick'; song: RequestedSong}
  | {kind: 'qr'}
  | {kind: 'settings'}
  | null;

// 링크가 아직 없을 때: 친구에게 보일 이름을 받고 만든다. 게스트는 로그인부터.
const CreateLink = ({
  onCreated,
}: {
  onCreated: (link: SongRequestLink) => void;
}) => {
  const {isGuest, goLogin} = useGuestLogin();
  const nickname = useMemberStore(s => s.memberInfo.nickname);
  const [typed, setTyped] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const name = typed ?? defaultRequestName(nickname);

  const create = async () => {
    logButtonClick('song_request_create');
    setBusy(true);
    try {
      onCreated(await putSongRequestLink({displayName: name.trim()}));
    } catch {
      showToast(RETRY);
      setBusy(false);
    }
  };

  return (
    <View style={tw`px-4 pt-6`}>
      <CustomText
        style={tw`text-[${designatedColor.TEXT}] text-[22px] font-bold`}>
        친구에게 신청곡 받기
      </CustomText>
      <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] mt-2`}>
        링크를 보내면 친구가 앱 없이도 불러 달라는 곡을 골라 보내요
      </CustomText>
      {isGuest ? (
        <>
          <CustomText style={tw`text-[${designatedColor.TEXT}] mt-6`}>
            로그인하면 신청곡을 받을 수 있어요
          </CustomText>
          <PartyButton
            label="로그인하고 링크 만들기"
            onPress={goLogin}
            primary
          />
        </>
      ) : (
        <>
          <CustomText style={tw`text-[${designatedColor.TEXT}] mt-6 mb-2`}>
            친구에게 보일 이름
          </CustomText>
          <TextInput
            value={name}
            onChangeText={setTyped}
            maxLength={8}
            placeholder="이름 또는 별명"
            placeholderTextColor={designatedColor.TEXT_MUTED}
            returnKeyType="done"
            accessibilityLabel="친구에게 보일 이름"
            style={tw`min-h-[48px] rounded-[14px] px-4 text-[16px] text-[${designatedColor.TEXT}] bg-[${designatedColor.SURFACE}]`}
          />
          <PartyButton
            label="링크 만들기"
            onPress={create}
            disabled={busy || isGuest === null || !name.trim()}
            primary
          />
        </>
      )}
    </View>
  );
};

const SmallButton = ({
  label,
  text,
  primary,
  disabled,
  onPress,
}: {
  label: string;
  text: string;
  primary?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) => (
  <TouchableOpacity
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={disabled ? {disabled} : undefined}
    disabled={disabled}
    onPress={onPress}
    style={tw`min-h-[44px] px-4 rounded-full items-center justify-center mr-2 bg-[${
      primary ? designatedColor.ACCENT : designatedColor.SURFACE
    }] ${disabled ? 'opacity-50' : ''}`}>
    <CustomText
      style={tw`text-[14px] font-bold text-[${
        primary ? designatedColor.ON_ACCENT : designatedColor.TEXT
      }]`}>
      {text}
    </CustomText>
  </TouchableOpacity>
);

// 친구가 웹 링크로 보낸 신청곡을 보고, 부르고, 담고, 정리한다.
function SongRequestScreen({navigation}: Props) {
  const qc = useQueryClient();
  const {data, isError, refetch} = useQuery({
    queryKey: KEY,
    queryFn: getSongRequests,
    retry: false,
  });
  const [sheet, setSheet] = useState<Sheet>(null);
  const [singing, setSinging] = useState<number[]>([]);
  const busy = useRef(new Set<number>()); // 보내는 중 탭은 무시
  const close = () => setSheet(null);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch]),
  );

  const hasLink = Boolean(data?.link);
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () =>
        hasLink ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="신청곡 설정"
            hitSlop={{top: 12, bottom: 12, left: 12, right: 12}}
            onPress={() => setSheet({kind: 'settings'})}
            style={tw`mr-4`}>
            <CustomText style={tw`text-[${designatedColor.TEXT}] text-[15px]`}>
              설정
            </CustomText>
          </TouchableOpacity>
        ) : null,
    });
  }, [navigation, hasLink]);

  const setLink = (link: SongRequestLink) =>
    qc.setQueryData<SongRequests>(KEY, old => ({
      songs: old?.songs ?? [],
      link,
    }));
  const reload = () => qc.invalidateQueries({queryKey: KEY});

  const takeOff = async (songId: number) => {
    await doneSongRequest(songId);
    qc.setQueryData<SongRequests>(
      KEY,
      old => old && {...old, songs: old.songs.filter(s => s.songId !== songId)},
    );
    reload();
  };

  const sang = async (songId: number) => {
    if (busy.current.has(songId)) {
      return;
    }
    busy.current.add(songId);
    setSinging([...busy.current]);
    logButtonClick('song_request_sing');
    try {
      await postSing(songId); // 하루에 한 번만 쌓이므로 다시 눌러도 된다
      await takeOff(songId);
      qc.invalidateQueries({queryKey: ['explore']});
    } catch {
      showToast(RETRY);
    } finally {
      busy.current.delete(songId);
      setSinging([...busy.current]);
    }
  };

  const keep = async (songId: number) => {
    try {
      if (await addKeep(songId)) {
        showToast('보관함에 담았어요');
      }
    } catch {
      showToast(RETRY);
    }
  };

  const songs = data?.songs ?? [];
  const pick = (except?: number) => {
    const pool = songs.filter(s => s.songId !== except);
    setSheet({
      kind: 'pick',
      song: pool[Math.floor(Math.random() * pool.length)],
    });
  };

  const page = tw`flex-1 bg-[${designatedColor.BACKGROUND}]`;
  if (!data) {
    return (
      <View style={page}>
        {isError ? (
          <View style={tw`px-4 pt-10`}>
            <CustomText
              style={tw`text-[${designatedColor.TEXT}] text-center mb-2`}>
              불러오지 못했어요
            </CustomText>
            <PartyButton label="다시 시도" onPress={() => refetch()} />
          </View>
        ) : (
          <ActivityIndicator
            style={tw`mt-10`}
            size="large"
            color={designatedColor.ACCENT}
          />
        )}
      </View>
    );
  }
  const {link} = data;
  if (!link) {
    return (
      <View style={page}>
        <CreateLink onCreated={setLink} />
      </View>
    );
  }

  const share = () => {
    logButtonClick('song_request_share');
    Share.share({message: requestShareText(link.url)}).catch(() => {});
  };

  const row = ({item}: {item: RequestedSong}) => (
    <View
      style={tw`mx-4 mb-3 p-4 rounded-[16px] bg-[${designatedColor.SURFACE}]`}>
      <View style={tw`flex-row items-center`}>
        {item.album.startsWith('http') ? (
          <Image
            source={{uri: item.album}}
            style={tw`w-[48px] h-[48px] rounded-[8px] mr-3`}
          />
        ) : null}
        <View style={tw`flex-1`}>
          <CustomText
            numberOfLines={2}
            style={tw`text-[${designatedColor.TEXT}] text-[16px] font-bold`}>
            {item.songName}
          </CustomText>
          <CustomText
            numberOfLines={1}
            style={tw`text-[${designatedColor.TEXT_MUTED}] text-[13px] mt-1`}>
            {item.singerName}
          </CustomText>
        </View>
        <CustomText
          style={tw`text-[${designatedColor.ACCENT}] text-[15px] font-bold ml-3`}>
          {`TJ ${item.songNumber}`}
        </CustomText>
      </View>
      <CustomText style={tw`text-[${designatedColor.TEXT}] text-[14px] mt-3`}>
        {requesterText(item.requests)}
      </CustomText>
      <View style={tw`flex-row mt-3`}>
        <SmallButton
          label={`${item.songName} 불렀어요`}
          text="불렀어요"
          primary
          disabled={singing.includes(item.songId)}
          onPress={() => sang(item.songId)}
        />
        <SmallButton
          label={`${item.songName} 담기`}
          text="담기"
          onPress={() => keep(item.songId)}
        />
        <SmallButton
          label={`${item.songName} 더 보기`}
          text="⋯"
          onPress={() => setSheet({kind: 'menu', song: item})}
        />
      </View>
    </View>
  );

  return (
    <View style={page}>
      <FlatList
        data={songs}
        keyExtractor={s => String(s.songId)}
        renderItem={row}
        contentContainerStyle={tw`pb-32`}
        ListHeaderComponent={
          <View style={tw`px-4 pt-4 pb-4`}>
            <CustomText
              style={tw`text-[${designatedColor.TEXT}] text-[22px] font-bold mb-3`}>
              {`받은 신청곡 ${requestCount(songs)}`}
            </CustomText>
            {link.isOpen ? null : (
              <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}] mb-3`}>
                지금은 신청을 받지 않아요. 설정에서 다시 켤 수 있어요
              </CustomText>
            )}
            <View style={tw`flex-row`}>
              <SmallButton
                label="링크 공유"
                text="링크 공유"
                primary
                disabled={!link.isOpen}
                onPress={share}
              />
              <SmallButton
                label="QR"
                text="QR"
                disabled={!link.isOpen}
                onPress={() => setSheet({kind: 'qr'})}
              />
              {songs.length ? (
                <SmallButton
                  label="하나 뽑기"
                  text="하나 뽑기"
                  onPress={() => {
                    logButtonClick('song_request_pick');
                    pick();
                  }}
                />
              ) : null}
            </View>
          </View>
        }
        ListEmptyComponent={
          <CustomText
            style={tw`text-[${designatedColor.TEXT_MUTED}] text-center px-4 py-10`}>
            링크를 보내면 여기에 신청곡이 모여요
          </CustomText>
        }
      />
      <SongRequestSheet visible={sheet !== null} onClose={close}>
        {sheet?.kind === 'menu' ? (
          <RequestMenu
            song={sheet.song}
            onDelete={async () => {
              await takeOff(sheet.song.songId);
              close();
            }}
            onReport={async requestId => {
              await reportSongRequest(requestId);
              reload();
              close();
              showToast('이 사람의 신청은 더 안 받아요');
            }}
          />
        ) : null}
        {sheet?.kind === 'pick' ? (
          <PickedRequest
            song={sheet.song}
            onAgain={
              songs.length > 1 ? () => pick(sheet.song.songId) : undefined
            }
            onClose={close}
          />
        ) : null}
        {sheet?.kind === 'qr' ? <RequestQr link={link} /> : null}
        {sheet?.kind === 'settings' ? (
          <RequestSettings
            link={link}
            onRename={async displayName => {
              setLink(await putSongRequestLink({displayName}));
              close();
              showToast('이름을 바꿨어요');
            }}
            onToggle={async isOpen => {
              setLink(await putSongRequestLink({isOpen}));
            }}
            onRotate={async () => {
              setLink(await rotateSongRequestLink());
              close();
              showToast('새 링크를 만들었어요');
            }}
            onClear={async () => {
              await clearSongRequests();
              qc.setQueryData<SongRequests>(KEY, {link, songs: []});
              reload();
              close();
              showToast('모두 지웠어요');
            }}
            onUnblock={async () => {
              await clearSongRequestBlocks();
              close();
              showToast('막은 사람을 모두 풀었어요');
            }}
          />
        ) : null}
      </SongRequestSheet>
    </View>
  );
}

export default SongRequestScreen;
