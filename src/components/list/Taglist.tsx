import React, {useState} from 'react';
import {View, TouchableOpacity} from 'react-native';
import tw from 'twrnc';
import CustomText from '../text/CustomText';
import {SectionHeader} from '../module/SectionHeader';
import {designatedColor} from '../../constants';
import {t} from '../../i18n';
import {tServer} from '../../i18n/server';

type TaglistProps = {
  tags: string[];
  handleOnTagButton: (tag: string) => void;
};

const FOLDED_COUNT = 8;

const Taglist = ({tags, handleOnTagButton}: TaglistProps) => {
  const [expanded, setExpanded] = useState(false);
  const canExpand = tags.length > FOLDED_COUNT;
  const displayedTags = expanded ? tags : tags.slice(0, FOLDED_COUNT);

  return (
    <View style={tw`w-full`}>
      <SectionHeader
        title={t('장르별 노래')}
        actionLabel={
          canExpand ? (expanded ? t('접기') : t('전체 보기')) : undefined
        }
        onPressAction={() => setExpanded(prev => !prev)}
      />
      <View style={tw`flex-row flex-wrap px-4 -mx-1`}>
        {displayedTags.map(tag => (
          <View key={tag} style={tw`w-1/4 px-1 mb-2`}>
            <TouchableOpacity
              onPress={() => handleOnTagButton(tag)}
              activeOpacity={0.8}
              style={tw`bg-[${designatedColor.SURFACE}] rounded-[10px] py-2.5`}>
              <CustomText
                style={tw`text-[${designatedColor.TEXT}] text-[12px] font-medium text-center`}
                numberOfLines={1}>
                {tServer(tag)}
              </CustomText>
            </TouchableOpacity>
          </View>
        ))}
      </View>
    </View>
  );
};

export {Taglist};
