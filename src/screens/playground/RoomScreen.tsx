import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {BackHandler, Linking, Share, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {StackScreenProps} from '@react-navigation/stack';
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
  const [canGoBack, setCanGoBack] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const remember = useRoomStore(s => s.remember);

  useEffect(() => {
    remember(code);
  }, [remember, code]);

  const reopen = () => {
    setCanGoBack(false);
    setFailed(false);
    setAttempt(n => n + 1);
  };

  // 곡 넣기 같은 방 안의 화면이 떠 있으면 그것부터 닫는다
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (canGoBack) {
          web.current?.goBack();
        }
        return canGoBack;
      });
      return () => sub.remove();
    }, [canGoBack]),
  );
  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <IconButton
          Icon={ArrowLeftIcon}
          size={28}
          onPress={() =>
            canGoBack ? web.current?.goBack() : navigation.goBack()
          }
        />
      ),
    });
  }, [navigation, canGoBack]);

  const tell = (js: string) => web.current?.injectJavaScript(`${js};true;`);

  const keep = async (songId: number) => {
    logButtonClick('room_keep');
    let kept = false;
    try {
      kept = Boolean(await addKeep(songId));
    } catch {
      showToast('잠시 후 다시 시도해 주세요');
    }
    tell(`window.onKept(${songId},${kept})`);
  };

  // shortcut: 기본 보관함의 최근 100곡만, 보관함을 여러 개 쓰는 사람이 찾으면 고르기를 넣는다
  const sendKeeps = async () => {
    let songs: Pick<Song, 'songId' | 'songName' | 'singerName'>[] | null = null;
    try {
      const res = await getKeepV2('recent', -1, 100);
      songs = res.data.songs.map(({songId, songName, singerName}: Song) => ({
        songId,
        songName,
        singerName,
      }));
    } catch {
      // 못 읽었다고 화면이 알린다
    }
    tell(`window.onKeeps(${JSON.stringify(songs)})`);
  };

  const onMessage = (e: WebViewMessageEvent) => {
    const m = parse(e.nativeEvent.data);
    if (m.type === 'keep' && Number.isInteger(m.songId)) {
      keep(m.songId);
    } else if (m.type === 'keeps') {
      sendKeeps();
    } else if (m.type === 'share' && typeof m.text === 'string') {
      logButtonClick('room_share');
      Share.share({message: m.text}).catch(() => {});
    }
  };

  if (failed) {
    return (
      <View style={tw`flex-1 px-4 pt-10 bg-[${designatedColor.BACKGROUND}]`}>
        <CustomText style={tw`text-[${designatedColor.TEXT}] text-center mb-2`}>
          연결하지 못했어요
        </CustomText>
        <PartyButton label="다시 시도" onPress={reopen} />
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
      onNavigationStateChange={s => setCanGoBack(s.canGoBack)}
      onMessage={onMessage}
      onError={() => setFailed(true)}
      onContentProcessDidTerminate={reopen}
      onRenderProcessGone={reopen}
      hideKeyboardAccessoryView
      overScrollMode="never"
    />
  );
}

export default RoomScreen;
