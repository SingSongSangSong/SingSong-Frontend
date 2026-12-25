import React, {useCallback, useLayoutEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {StackScreenProps} from '@react-navigation/stack';
import ShareFile from 'react-native-share';
import {WebView, WebViewMessageEvent} from 'react-native-webview';
import tw from 'twrnc';
import ArrowLeftIcon from '../../assets/svg/arrowLeft.svg';
import {IconButton} from '../../components/button/IconButton';
import {PartyButton} from '../../components/module/PartyButton';
import CustomText from '../../components/text/CustomText';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import {getKeepV2} from '../../api/keep-api';
import useRoomStore from '../../store/useRoomStore';
import {PlaygroundStackParamList, Song} from '../../types';
import {logButtonClick, showToast} from '../../utils';
import {addKeep} from '../../utils/keepActions';
import {isRoomUrl, roomUrl} from '../../utils/room';
import {loadSongNames, shownSong} from '../../hooks/useSongName';
import {t} from '../../i18n';

type Props = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_ROOM
>;

const PAGE = '#0E0F12'; // 웹 화면의 바탕색

const parse = (data: string) => {
  try {
    return JSON.parse(data) ?? {};
  } catch {
    return {};
  }
};

// 친구들이 웹에서 보는 것과 같은 방 화면. 담기·내 보관함·공유만 앱이 거든다.
function RoomScreen({navigation, route}: Props) {
  const {code, hostKey} = route.params;
  const web = useRef<WebView<object>>(null);
  const [inner, setInner] = useState(false); // 방 안에 닫을 창이 떠 있다
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const remember = useRoomStore(s => s.remember);

  const reopen = () => {
    setInner(false);
    setFailed(false);
    setAttempt(n => n + 1);
  };

  const tell = (js: string) => web.current?.injectJavaScript(`${js};true;`);

  // 곡 넣기나 게임처럼 방 안의 창이 떠 있으면 그것부터 닫는다
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (inner) {
          tell('window.onBack()');
        }
        return inner;
      });
      return () => sub.remove();
    }, [inner]),
  );
  useLayoutEffect(() => {
    navigation.setOptions({
      gestureEnabled: !inner,
      headerLeft: () => (
        <IconButton
          Icon={ArrowLeftIcon}
          size={28}
          label={t('뒤로')}
          onPress={() =>
            inner ? tell('window.onBack()') : navigation.goBack()
          }
        />
      ),
    });
  }, [navigation, inner]);

  const keep = async (songId: number) => {
    logButtonClick('room_keep');
    let kept = false;
    try {
      kept = Boolean(await addKeep(songId));
    } catch {
      showToast(t('잠시 후 다시 시도해 주세요'));
    }
    tell(`window.onKept(${songId},${kept})`);
  };

  const shareCard = async (image: string) => {
    logButtonClick('room_card_share');
    try {
      // 안드로이드: 기본 저장 위치는 라이브러리의 FileProvider가 열어 주지 않아 항상 실패한다
      await ShareFile.open({url: image, useInternalStorage: true});
    } catch (e: any) {
      // 공유 창을 닫은 것은 오류가 아니다
      if (!/did not share|cancel/i.test(String(e?.message))) {
        showToast(t('공유하지 못했어요'));
      }
    }
  };

  // shortcut: 기본 보관함의 최근 100곡만, 보관함을 여러 개 쓰는 사람이 찾으면 고르기를 넣는다
  const sendKeeps = async () => {
    let songs: Pick<Song, 'songId' | 'songName' | 'singerName'>[] | null = null;
    try {
      const res = await getKeepV2('recent', -1, 100);
      const kept: Song[] = res.data.songs;
      await loadSongNames(kept.map(s => s.songId));
      songs = kept.map(({songId, songName, singerName}) => {
        const {title, sub} = shownSong(songId, songName, singerName);
        return {songId, songName: title, singerName: sub};
      });
    } catch {
      // 못 읽었다고 화면이 알린다
    }
    tell(`window.onKeeps(${JSON.stringify(songs)})`);
  };

  const onMessage = (e: WebViewMessageEvent) => {
    const m = parse(e.nativeEvent.data);
    if (m.type === 'in') {
      remember(code);
      tell('window.canShareCard=true'); // 이 앱은 카드 이미지를 공유할 수 있다
    } else if (m.type === 'inner') {
      setInner(m.on === true);
    } else if (m.type === 'keep' && Number.isInteger(m.songId)) {
      keep(m.songId);
    } else if (m.type === 'keeps') {
      sendKeeps();
    } else if (m.type === 'share' && typeof m.text === 'string') {
      logButtonClick('room_share');
      Share.share({message: m.text}).catch(() => {});
    } else if (
      m.type === 'card' &&
      String(m.image).startsWith('data:image/png;base64,')
    ) {
      shareCard(m.image);
    }
  };

  if (failed) {
    return (
      <View style={tw`flex-1 px-4 pt-10 bg-[${designatedColor.BACKGROUND}]`}>
        <CustomText style={tw`text-[${designatedColor.TEXT}] text-center mb-2`}>
          {t('연결하지 못했어요')}
        </CustomText>
        <PartyButton label={t('다시 시도')} onPress={reopen} />
      </View>
    );
  }
  return (
    <WebView<object> // 기본 타입 인자(undefined)로는 props가 never가 된다
      key={attempt}
      ref={web}
      source={{uri: roomUrl(code, hostKey)}}
      style={{flex: 1, backgroundColor: PAGE}}
      originWhitelist={['*']} // 어디로 갈지는 아래에서 정한다
      onShouldStartLoadWithRequest={({url}) => {
        if (isRoomUrl(url, code)) {
          return true;
        }
        if (url.startsWith('https://')) {
          Linking.openURL(url).catch(() => {});
        }
        return false;
      }}
      onMessage={onMessage}
      onError={() => setFailed(true)}
      onHttpError={({nativeEvent: {statusCode}}) => {
        if (statusCode >= 500 || statusCode === 429) {
          setFailed(true);
        }
      }}
      startInLoadingState
      renderLoading={() => (
        <View style={[StyleSheet.absoluteFill, tw`bg-[${PAGE}] pt-10`]}>
          <ActivityIndicator size="large" color={designatedColor.ACCENT} />
        </View>
      )}
      onContentProcessDidTerminate={reopen}
      onRenderProcessGone={reopen}
      hideKeyboardAccessoryView
      overScrollMode="never"
    />
  );
}

export default RoomScreen;
