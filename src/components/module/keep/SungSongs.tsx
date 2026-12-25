import React, {useState} from 'react';
import {Alert, SectionList, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {useQuery} from '@tanstack/react-query';
import {designatedColor} from '../../../constants';
import {ExploreSong, SungSong} from '../../../types';
import {deleteSungSong, getSungSongs} from '../../../api/sung-api';
import queryClient from '../../../api/queryClient';
import DeleteIcon from '../../../assets/svg/delete.svg';
import {dayTitle, groupByDay} from '../../../utils/sung';
import {showToast} from '../../../utils/toast';
import {EmptyState} from '../../message/EmptyState';
import CustomText from '../../text/CustomText';
import {MyKeyButton} from '../MyKeyButton';
import {t} from '../../../i18n';
import {SongName} from '../../../hooks/useSongName';

type Props = {onPressSong: (song: ExploreSong) => void; onAdd: () => void};

const remove = async (sungId: number) => {
  try {
    await deleteSungSong(sungId);
  } catch {
    showToast(t('잠시 후 다시 시도해 주세요'));
    return;
  }
  queryClient.setQueryData<SungSong[]>(['sungSongs'], old =>
    old?.filter(s => s.sungId !== sungId),
  );
  // 오늘 부른 곡, 그리고 지우기 전에 떠난 목록 요청
  ['explore', 'sungSongs'].forEach(k =>
    queryClient.invalidateQueries({queryKey: [k]}),
  );
};

// 보관함의 "부른 노래" 탭: 불렀어요 기록을 날짜별로 본다
const SungSongs = ({onPressSong, onAdd}: Props) => {
  const [pulled, setPulled] = useState(false); // 뒤에서 새로 받을 때는 목록이 밀리지 않게
  const {data, isError, refetch} = useQuery({
    queryKey: ['sungSongs'],
    queryFn: getSungSongs,
  });

  const button = (label: string, onPress: () => void) => (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      activeOpacity={0.8}
      style={tw`mx-4 my-3 py-3 rounded-[14px] items-center bg-[${designatedColor.ACCENT}]`}>
      <CustomText style={tw`font-bold text-[${designatedColor.ON_ACCENT}]`}>
        {label}
      </CustomText>
    </TouchableOpacity>
  );

  if (!data) {
    return isError ? (
      <View style={tw`flex-1 justify-center`}>
        <CustomText
          style={tw`text-center text-[${designatedColor.TEXT_MUTED}]`}>
          {t('부른 노래를 불러오지 못했어요')}
        </CustomText>
        {button(t('다시 시도'), () => refetch())}
      </View>
    ) : (
      <View style={tw`flex-1`} />
    );
  }

  const confirmRemove = (s: SungSong, title: string) =>
    Alert.alert(t('이 기록을 지울까요?'), `${dayTitle(s.sungOn)} · ${title}`, [
      {text: t('취소'), style: 'cancel'},
      {
        text: t('지우기'),
        style: 'destructive',
        onPress: () => remove(s.sungId),
      },
    ]);

  return (
    <SectionList
      style={tw`flex-1`}
      contentContainerStyle={tw`flex-grow pb-28`}
      sections={groupByDay(data)}
      keyExtractor={s => String(s.sungId)}
      stickySectionHeadersEnabled={false}
      refreshing={pulled}
      onRefresh={() => {
        setPulled(true);
        refetch().finally(() => setPulled(false));
      }}
      ListHeaderComponent={button(t('부른 곡 한 번에 적기'), onAdd)}
      ListEmptyComponent={
        <View style={tw`mt-16`}>
          <EmptyState
            message={t('아직 적은 노래가 없어요')}
            character="sangsong"
          />
          <CustomText
            style={tw`mt-2 text-center text-[13px] text-[${designatedColor.TEXT_MUTED}]`}>
            {t(
              '부른 곡과 내 키를 적어 두면\n다음에 코노에서 바로 찾을 수 있어요',
            )}
          </CustomText>
        </View>
      }
      renderSectionHeader={({section}) => (
        <CustomText
          style={tw`px-4 pt-3 pb-1 text-[13px] font-bold text-[${designatedColor.TEXT_MUTED}]`}>
          {t('{title} · {n}곡', {title: section.title, n: section.data.length})}
        </CustomText>
      )}
      renderItem={({item}) => (
        <SongName song={item}>
          {({title, sub, lines}) => (
            <View style={tw`flex-row items-center px-4 py-3`}>
              <TouchableOpacity
                onPress={() => onPressSong(item)}
                accessibilityRole="button"
                accessibilityLabel={t('{songName} 상세 보기', {
                  songName: title,
                })}
                activeOpacity={0.8}
                style={tw`flex-1 flex-row items-center mr-2`}>
                <CustomText
                  style={tw`w-14 text-[${designatedColor.ACCENT}] font-bold text-[14px]`}>
                  {item.songNumber}
                </CustomText>
                <View style={tw`flex-1`}>
                  <CustomText
                    numberOfLines={1}
                    style={tw`text-[${designatedColor.TEXT}] font-bold text-[14px]`}>
                    {title}
                  </CustomText>
                  <CustomText
                    numberOfLines={lines}
                    style={tw`text-[${designatedColor.TEXT_MUTED}] text-[12px]`}>
                    {sub}
                  </CustomText>
                </View>
              </TouchableOpacity>
              <MyKeyButton
                songId={item.songId}
                songName={title}
                myKey={item.myKey}
              />
              <TouchableOpacity
                onPress={() => confirmRemove(item, title)}
                accessibilityRole="button"
                accessibilityLabel={t('{songName} {day} 기록 지우기', {
                  songName: title,
                  day: dayTitle(item.sungOn),
                })}
                hitSlop={{top: 12, bottom: 12, left: 6, right: 12}}
                style={tw`ml-3`}>
                <DeleteIcon
                  width={18}
                  height={18}
                  color={designatedColor.TEXT_MUTED}
                />
              </TouchableOpacity>
            </View>
          )}
        </SongName>
      )}
    />
  );
};

export {SungSongs};
