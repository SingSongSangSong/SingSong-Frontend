import React, {useRef, useState} from 'react';
import {
  View,
  TouchableOpacity,
  FlatList,
  useWindowDimensions,
} from 'react-native';
import tw from 'twrnc';
import {HotTrendingItem} from '../item/HotTrendingItem';
import {designatedColor} from '../../constants';
import useChartV2Store from '../../store/useChartV2Store';
import {EmptyState} from '../message/EmptyState';
import CustomText from '../text/CustomText';
import {ChartSong} from '../../types/songs';
import {firstSongs, chunkSongs} from '../../utils/chart';

interface HotTrendingV2Props {
  onPressSongButton: (
    songId: number,
    songNumber: number,
    songName: string,
    singerName: string,
    album: string,
    melonLink: string,
    isMr: boolean,
    isLive: boolean,
    lyricsVideoId: string,
  ) => void;
}

const PAGE_SIZE = 5;
const PAGE_GAP = 8;

const ageGroups = ['ALL', '10', '20', '30', '40+'];

const showAgeGroup = (ageGroup: string) => {
  switch (ageGroup) {
    case 'ALL':
      return '전체';
    case '10':
      return '10대';
    case '20':
      return '20대';
    case '30':
      return '30대';
    case '40+':
      return '40대 이상';
    default:
      return ageGroup; // 다른 값은 그대로 반환
  }
};

const HotTrendingV2 = ({onPressSongButton}: HotTrendingV2Props) => {
  const selectedCharts = useChartV2Store(state => state.selectedCharts);
  const selectedAgeGroup = useChartV2Store(state => state.selectedAgeGroup);
  const selectedGender = useChartV2Store(state => state.selectedGender);
  const [currentAgeGroup, setCurrentAgeGroup] = useState(selectedAgeGroup); // 연령대
  const setSelectedCharts = useChartV2Store(state => state.setSelectedCharts);

  // 연령대 버튼 클릭 시 연령대 데이터 로드
  const handleAgeGroupChange = (ageGroup: string) => {
    setCurrentAgeGroup(ageGroup);
    setPage(0);
    listRef.current?.scrollToOffset({offset: 0, animated: false});
    setSelectedCharts(selectedGender, ageGroup);
  };

  const [page, setPage] = useState(0);
  const listRef = useRef<FlatList<ChartSong[]>>(null);
  const {width} = useWindowDimensions();
  const pageWidth = width * 0.9;
  const interval = pageWidth + PAGE_GAP;

  const songs = firstSongs([selectedCharts], 10);
  const pages = chunkSongs(songs, PAGE_SIZE);

  return (
    <View>
      {/* 연령대 탭 */}
      <View style={tw`flex-row px-4 mb-2`}>
        {ageGroups.map(ageGroup => (
          <TouchableOpacity
            key={ageGroup}
            onPress={() => handleAgeGroupChange(ageGroup)}
            activeOpacity={0.8}
            style={[
              tw`py-2 mr-5`,
              {
                borderBottomWidth: currentAgeGroup === ageGroup ? 2 : 0,
                borderBottomColor: designatedColor.ACCENT,
              },
            ]}>
            <CustomText
              style={[
                tw`text-[13px]`,
                currentAgeGroup === ageGroup
                  ? tw`font-bold text-[${designatedColor.ACCENT}]`
                  : tw`text-[${designatedColor.TEXT_MUTED}]`,
              ]}>
              {showAgeGroup(ageGroup)}
            </CustomText>
          </TouchableOpacity>
        ))}
      </View>
      {songs.length > 0 ? (
        <>
          <FlatList
            ref={listRef}
            data={pages}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={interval}
            decelerationRate="fast"
            contentContainerStyle={tw`px-4`}
            keyExtractor={(_, index) => String(index)}
            onMomentumScrollEnd={e =>
              setPage(Math.round(e.nativeEvent.contentOffset.x / interval))
            }
            renderItem={({item: pageSongs}) => (
              <View style={{width: pageWidth, marginRight: PAGE_GAP}}>
                {pageSongs.map(item => (
                  <HotTrendingItem
                    key={item.songId}
                    artistName={item.artistName}
                    isMr={item.isMr}
                    isNew={item.isNew}
                    isLive={item.isLive}
                    album={item.album}
                    melonLink={item.melonLink}
                    ranking={item.ranking}
                    songName={item.songName}
                    songNumber={item.songNumber}
                    disabled={false}
                    onPress={() => {
                      onPressSongButton(
                        item.songId,
                        item.songNumber,
                        item.songName,
                        item.artistName,
                        item.album,
                        item.melonLink,
                        item.isMr,
                        item.isLive,
                        item.lyricsVideoId || '',
                      );
                    }}
                  />
                ))}
              </View>
            )}
          />
          {pages.length > 1 && (
            <View style={tw`flex-row justify-center mt-2`}>
              {pages.map((_, index) => (
                <View
                  key={index}
                  style={[
                    tw`w-1.5 h-1.5 rounded-full mx-1`,
                    {
                      backgroundColor:
                        index === page
                          ? designatedColor.ACCENT
                          : designatedColor.TEXT_MUTED,
                    },
                  ]}
                />
              ))}
            </View>
          )}
        </>
      ) : (
        <View style={tw`justify-center items-center h-[91]`}>
          <EmptyState message="아직 순위 정보가 없어요" size={70} />
        </View>
      )}
    </View>
  );
};

export {HotTrendingV2};
