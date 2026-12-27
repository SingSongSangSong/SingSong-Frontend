import React from 'react';
import {FlatList, View} from 'react-native';
import {SearchRecentType} from '../../types';
import {SearchRecentItem} from '..';
import tw from 'twrnc';

interface SearchRecentListProps {
  recentlistData: SearchRecentType[];
  onPress: (searchText: string) => void;
  onDeletePress: (id: number) => void;
  footer?: React.ReactElement;
}

const SearchRecentList = ({
  recentlistData,
  onPress,
  onDeletePress,
  footer,
}: SearchRecentListProps) => {
  const renderItem = ({item}: {item: SearchRecentType}) => (
    <View style={tw`w-full`}>
      <SearchRecentItem
        date={item.date}
        recentText={item.recentText}
        onPress={() => onPress(item.recentText)}
        onDeletePress={() => onDeletePress(item.id)}
      />
    </View>
  );

  return (
    <FlatList
      data={recentlistData}
      renderItem={renderItem}
      ListFooterComponent={footer}
      // 검색 화면은 자판이 떠 있는 채로 열려, 아래 곡이 한 번에 눌리고 내리면 자판이 비킨다
      keyboardShouldPersistTaps={footer ? 'handled' : undefined}
      keyboardDismissMode={footer ? 'on-drag' : undefined}
    />
  );
};

export {SearchRecentList};
