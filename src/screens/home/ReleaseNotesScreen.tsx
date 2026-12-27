import React from 'react';
import {SafeAreaView, ScrollView, View} from 'react-native';
import tw from 'twrnc';
import CustomText from '../../components/text/CustomText';
import {designatedColor} from '../../constants';
import {RELEASE_NOTES} from '../../constants/releaseNotes';
import {getLang} from '../../i18n';

function ReleaseNotesScreen() {
  return (
    <SafeAreaView style={tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`}>
      <ScrollView contentContainerStyle={tw`px-6 pt-4 pb-8`}>
        {RELEASE_NOTES.map(({version, notes}) => (
          <View key={version} style={tw`mb-8`}>
            <CustomText
              style={tw`mb-3 text-[18px] font-bold text-[${designatedColor.TEXT}]`}>
              {version}
            </CustomText>
            {notes[getLang()].map(note => (
              <View key={note} style={tw`flex-row mb-2`}>
                <CustomText style={tw`mr-2 text-[${designatedColor.ACCENT}]`}>
                  •
                </CustomText>
                <CustomText
                  style={tw`flex-1 leading-[22px] text-[${designatedColor.TEXT}]`}>
                  {note}
                </CustomText>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

export default ReleaseNotesScreen;
