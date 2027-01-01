import React, {useRef, useState} from 'react';
import {FlatList, Keyboard, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {StackScreenProps} from '@react-navigation/stack';
import {useQuery} from '@tanstack/react-query';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {designatedColor, keepStackNavigations} from '../../constants';
import {KeepStackParamList, Song} from '../../types';
import {getKeepLists, getKeepListSongs} from '../../api/keepList-api';
import {getSearch} from '../../api/search-api';
import {postSungSongs} from '../../api/sung-api';
import queryClient from '../../api/queryClient';
import CheckCircleIcon from '../../assets/svg/checkCircle.svg';
import PlusCircleIcon from '../../assets/svg/plusCircle.svg';
import {SearchInputForKeepSong} from '../../components/module/keep/SearchInputForKeepSong';
import CustomText from '../../components/text/CustomText';
import {requireLogin} from '../../utils/requireLogin';
import {showToast} from '../../utils/toast';
import {t} from '../../i18n';
import {SongName} from '../../hooks/useSongName';

type Props = StackScreenProps<
  KeepStackParamList,
  typeof keepStackNavigations.KEEP_SUNG_ADDITION
>;

const MAX = 50; // 서버 sungAddMax와 같다

const uniqueSongs = (songs: Song[]) => [
  ...new Map(songs.map(s => [s.songId, s])).values(),
];

// shortcut: 보관함마다 최근 100곡까지. 더 오래된 곡은 검색으로 찾는다
const keptSongs = async () => {
  const lists = await getKeepLists();
  const pages = await Promise.all(
    lists.map(l => getKeepListSongs(l.keepListId, 'recent', -1, 100)),
  );
  return uniqueSongs(pages.flatMap(p => p.data.songs));
};

const searchSongs = async (keyword: string) => {
  const {songName, artistName, songNumber} = (await getSearch(keyword)).data;
  return uniqueSongs([...songNumber, ...songName, ...artistName]);
};

function SungAdditionScreen({navigation}: Props) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [keyword, setKeyword] = useState('');
  const [picked, setPicked] = useState<number[]>([]);
  const saving = useRef(false);
  const {data, isError, refetch} = useQuery({
    queryKey: ['sungAddition', keyword],
    queryFn: () => (keyword ? searchSongs(keyword) : keptSongs()),
  });

  const changeText = (next: string) => {
    setText(next);
    if (next === '') {
      setKeyword(''); // 지우면 보관함 곡으로 돌아간다
    }
  };

  const toggle = (id: number) => {
    if (picked.includes(id)) {
      setPicked(picked.filter(x => x !== id));
    } else if (picked.length >= MAX) {
      showToast(t('한 번에 {n}곡까지 적을 수 있어요', {n: MAX}));
    } else {
      setPicked([...picked, id]);
    }
  };

  const save = async () => {
    if (saving.current) {
      return;
    }
    saving.current = true;
    try {
      if (!(await requireLogin('sing'))) {
        return;
      }
      const added = await postSungSongs(picked);
      ['sungSongs', 'explore'].forEach(k =>
        queryClient.invalidateQueries({queryKey: [k]}),
      );
      showToast(
        added ? t('{n}곡을 적었어요', {n: added}) : t('방금 적은 곡이에요'),
      );
      if (navigation.isFocused()) {
        navigation.goBack(); // 저장하는 사이 떠났으면 다른 화면을 닫지 않는다
      }
    } catch {
      showToast(t('잠시 후 다시 시도해 주세요'));
    } finally {
      saving.current = false;
    }
  };

  const message = isError
    ? t('곡을 불러오지 못했어요. 눌러서 다시 시도해 주세요')
    : !data
    ? ''
    : keyword
    ? t('검색 결과가 없어요')
    : t('보관함이 비어 있어요. 위에서 부른 곡을 검색해 보세요');

  return (
    <View style={tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`}>
      <SearchInputForKeepSong
        inputText={text}
        setInputText={changeText}
        handleOnPressBack={navigation.goBack}
        handleOnSubmit={() => {
          Keyboard.dismiss();
          setKeyword(text.trim());
        }}
        handleInputFocus={() => {}}
      />
      <FlatList
        style={tw`flex-1`}
        data={data ?? []}
        extraData={picked}
        keyExtractor={s => String(s.songId)}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          data?.length ? (
            <CustomText
              style={tw`px-4 pt-1 pb-2 text-[13px] text-[${designatedColor.TEXT_MUTED}]`}>
              {keyword ? t('검색 결과') : t('보관함에 담은 곡')}
            </CustomText>
          ) : undefined
        }
        ListEmptyComponent={
          <CustomText
            onPress={isError ? () => refetch() : undefined}
            style={tw`mt-16 px-8 text-center text-[${designatedColor.TEXT_MUTED}]`}>
            {message}
          </CustomText>
        }
        renderItem={({item}) => {
          const on = picked.includes(item.songId);
          const Icon = on ? CheckCircleIcon : PlusCircleIcon;
          return (
            <SongName song={item}>
              {({title, sub, lines}) => (
                <TouchableOpacity
                  onPress={() => toggle(item.songId)}
                  accessibilityRole="checkbox"
                  accessibilityState={{checked: on}}
                  accessibilityLabel={t('{songName} 고르기', {
                    songName: title,
                  })}
                  activeOpacity={0.8}
                  style={tw`flex-row items-center px-4 py-2.5`}>
                  <CustomText
                    style={tw`w-14 text-[${designatedColor.ACCENT}] font-bold text-[14px]`}>
                    {item.songNumber}
                  </CustomText>
                  <View style={tw`flex-1 mr-3`}>
                    <CustomText
                      numberOfLines={1}
                      style={tw`text-[${designatedColor.TEXT}] font-bold text-[14px]`}>
                      {title}
                    </CustomText>
                    <CustomText
                      numberOfLines={lines}
                      style={tw`text-[${designatedColor.TEXT_MUTED}] text-[12px]`}>
                      {`${sub}${item.isMr ? ' · MR' : ''}${
                        item.isLive ? ' · LIVE' : ''
                      }`}
                    </CustomText>
                  </View>
                  <Icon
                    width={28}
                    height={28}
                    color={
                      on ? designatedColor.ACCENT : designatedColor.TEXT_MUTED
                    }
                  />
                </TouchableOpacity>
              )}
            </SongName>
          );
        }}
      />
      {picked.length > 0 && (
        <TouchableOpacity
          onPress={save}
          accessibilityRole="button"
          accessibilityLabel={t('{n}곡 적기', {n: picked.length})}
          activeOpacity={0.8}
          style={[
            tw`mx-4 mt-2 py-3.5 rounded-[14px] items-center bg-[${designatedColor.ACCENT}]`,
            {marginBottom: 12 + insets.bottom},
          ]}>
          <CustomText
            style={tw`font-bold text-[16px] text-[${designatedColor.ON_ACCENT}]`}>
            {t('{n}곡 적기', {n: picked.length})}
          </CustomText>
        </TouchableOpacity>
      )}
    </View>
  );
}

export default SungAdditionScreen;
