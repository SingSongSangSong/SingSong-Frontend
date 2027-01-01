import React, {useState} from 'react';
import {FlatList, Keyboard, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {useQuery} from '@tanstack/react-query';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {designatedColor} from '../../../constants';
import {Song} from '../../../types';
import {getKeepLists, getKeepListSongs} from '../../../api/keepList-api';
import {getSearch} from '../../../api/search-api';
import CheckCircleIcon from '../../../assets/svg/checkCircle.svg';
import PlusCircleIcon from '../../../assets/svg/plusCircle.svg';
import {SearchInputForKeepSong} from './SearchInputForKeepSong';
import CustomText from '../../text/CustomText';
import {showToast} from '../../../utils/toast';
import {t} from '../../../i18n';
import {SongName} from '../../../hooks/useSongName';

type Props = {
  name: string; // 처음 목록의 캐시 이름
  first: () => Promise<Song[]>; // 검색하기 전에 보이는 곡
  firstLabel: string;
  emptyText: string;
  max: number;
  maxText: string;
  submitLabel: (n: number) => string;
  onSubmit: (picked: Song[]) => void;
  onBack: () => void;
};

const uniqueSongs = (songs: Song[]) => [
  ...new Map(songs.map(s => [s.songId, s])).values(),
];

// shortcut: 보관함마다 최근 100곡까지. 더 오래된 곡은 검색으로 찾는다
export const keptSongs = async () => {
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

// 처음 목록이나 검색 결과에서 여러 곡을 고른다.
const SongPicker = ({
  name,
  first,
  firstLabel,
  emptyText,
  max,
  maxText,
  submitLabel,
  onSubmit,
  onBack,
}: Props) => {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [keyword, setKeyword] = useState('');
  const [picked, setPicked] = useState<Song[]>([]);
  const {data, isError, refetch} = useQuery({
    queryKey: [name, keyword],
    queryFn: () => (keyword ? searchSongs(keyword) : first()),
  });

  const changeText = (next: string) => {
    setText(next);
    if (next === '') {
      setKeyword(''); // 지우면 처음 목록으로 돌아간다
    }
  };

  const isOn = (song: Song) => picked.some(s => s.songId === song.songId);
  const toggle = (song: Song) => {
    if (isOn(song)) {
      setPicked(picked.filter(s => s.songId !== song.songId));
    } else if (picked.length >= max) {
      showToast(maxText);
    } else {
      setPicked([...picked, song]);
    }
  };

  const message = isError
    ? t('곡을 불러오지 못했어요. 눌러서 다시 시도해 주세요')
    : !data
    ? ''
    : keyword
    ? t('검색 결과가 없어요')
    : emptyText;

  return (
    <View style={tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`}>
      <SearchInputForKeepSong
        inputText={text}
        setInputText={changeText}
        handleOnPressBack={onBack}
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
              {keyword ? t('검색 결과') : firstLabel}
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
          const on = isOn(item);
          const Icon = on ? CheckCircleIcon : PlusCircleIcon;
          return (
            <SongName song={item}>
              {({title, sub, lines}) => (
                <TouchableOpacity
                  onPress={() => toggle(item)}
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
          onPress={() => onSubmit(picked)}
          accessibilityRole="button"
          accessibilityLabel={submitLabel(picked.length)}
          activeOpacity={0.8}
          style={[
            tw`mx-4 mt-2 py-3.5 rounded-[14px] items-center bg-[${designatedColor.ACCENT}]`,
            {marginBottom: 12 + insets.bottom},
          ]}>
          <CustomText
            style={tw`font-bold text-[16px] text-[${designatedColor.ON_ACCENT}]`}>
            {submitLabel(picked.length)}
          </CustomText>
        </TouchableOpacity>
      )}
    </View>
  );
};

export {SongPicker};
