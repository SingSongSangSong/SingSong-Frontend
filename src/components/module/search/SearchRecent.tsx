import React from 'react';
import {Keyboard, TouchableWithoutFeedback, View} from 'react-native';
import tw from 'twrnc';
import {designatedColor} from '../../../constants';
import {SearchRecentList} from '../..';
import useSearchRecentStore from '../../../store/useSearchRecentStore';
import CustomText from '../../text/CustomText';
import {t} from '../../../i18n';

interface SearchRecentProps {
  onPressRecent: (searchText: string) => void;
  footer?: React.ReactElement; // 최근 검색 아래에 이어서 보일 것
}

const SearchRecent = ({onPressRecent, footer}: SearchRecentProps) => {
  const orderedSearchRecents = useSearchRecentStore(
    state => state.orderedSearchRecents, // 최신 순서로 정렬된 검색 기록을 구독
  );
  const deleteSearchRecent = useSearchRecentStore(
    state => state.deleteSearchRecent,
  );

  return (
    <View style={tw`flex-1`}>
      {orderedSearchRecents.length != 0 || footer ? (
        <>
          <SearchRecentList
            recentlistData={orderedSearchRecents}
            onPress={onPressRecent}
            onDeletePress={deleteSearchRecent}
            footer={footer}
          />
        </>
      ) : (
        <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
          <View style={tw`flex-1 w-full justify-start pl-6 py-2`}>
            {/* <CustomText
              style={tw`text-[${designatedColor.WHITE}] font-bold text-[14px]`}>
              검색 TIP
            </CustomText>
            <CustomText style={tw`text-[${designatedColor.VIOLET3}] pt-1`}>
              노래 제목 검색 - 예시) Supernova
            </CustomText>
            <CustomText style={tw`text-[${designatedColor.VIOLET3}] pt-1`}>
              가수 이름 검색 - 예시) 에스파
            </CustomText>
            <CustomText style={tw`text-[${designatedColor.VIOLET3}] pt-1`}>
              노래방 번호 검색 - 예시) 86820
            </CustomText> */}
            <View style={tw`flex-1 justify-center items-center`}>
              <CustomText style={tw`text-[${designatedColor.GRAY2}]`}>
                {t('최근 검색이 없습니다')}
              </CustomText>
            </View>
          </View>
        </TouchableWithoutFeedback>
      )}
    </View>
  );
};

export {SearchRecent};
