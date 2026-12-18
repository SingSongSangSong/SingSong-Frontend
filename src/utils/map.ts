import {Alert, Linking} from 'react-native';

// 위치 권한·API 키 없이 지도 앱 검색 화면으로 넘긴다("코인노래방" 인코딩)
const QUERY = encodeURIComponent('코인노래방');

export const mapSearchUrl = (app: 'kakao' | 'naver'): string =>
  app === 'kakao'
    ? `https://map.kakao.com/link/search/${QUERY}`
    : `https://map.naver.com/p/search/${QUERY}`;

const open = (app: 'kakao' | 'naver') =>
  Linking.openURL(mapSearchUrl(app)).catch(() =>
    Alert.alert('지도를 열 수 없어요'),
  );

// 카카오맵·네이버지도 중 고르게 한다(앱이 깔려 있으면 OS가 앱으로 넘긴다)
export const openMapChooser = () =>
  Alert.alert('근처 코인노래방', '어느 지도로 찾아볼까요?', [
    {
      text: '카카오맵으로 열기',
      onPress: () => open('kakao'),
    },
    {
      text: '네이버지도로 열기',
      onPress: () => open('naver'),
    },
    {text: '취소', style: 'cancel'},
  ]);
