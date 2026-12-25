import React from 'react';
import {SafeAreaView, ScrollView, TextInput, View} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import tw from 'twrnc';
import {
  HomeStackParamList,
  KeepStackParamList,
  SearchStackParamList,
} from '../../types';
import {
  designatedColor,
  homeStackNavigations,
  keepStackNavigations,
  searchStackNavigations,
} from '../../constants';
import {OutlineButton, RadioButton} from '../../components';
import useReport from '../../hooks/useReport';
import CustomText from '../../components/text/CustomText';
import {t} from '../../i18n';

type ReportScreenProps =
  | StackScreenProps<
      KeepStackParamList,
      typeof keepStackNavigations.KEEP_REPORT
    >
  | StackScreenProps<HomeStackParamList, typeof homeStackNavigations.REPORT>
  | StackScreenProps<
      SearchStackParamList,
      typeof searchStackNavigations.SEARCH_REPORT
    >;

function ReportScreen(props: ReportScreenProps) {
  const commentId = props.route?.params?.reportCommentId; // 초기 카테고리
  const subjectMemberId = props.route?.params?.reportSubjectMemberId;
  const reportHandler = useReport(commentId, subjectMemberId);

  return (
    <SafeAreaView style={tw`flex-1 bg-[${designatedColor.BG}]`}>
      {/* 화면이 짧거나 키보드가 뜨면 신고 버튼이 밀려나서 스크롤로 감싼다 */}
      <ScrollView
        contentContainerStyle={tw`px-4`}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled">
        <CustomText
          style={tw`text-[${designatedColor.TEXT}] font-bold text-lg my-10`}>
          {t('신고 사유를 적어주세요')}
        </CustomText>
        <RadioButton handleOnPress={reportHandler.handleOnPressRadioButton} />
        <TextInput
          cursorColor={designatedColor.ACCENT}
          ref={reportHandler.textInputRef}
          style={tw`border-[${designatedColor.GRAY4}] h-40 border rounded-lg text-[${designatedColor.TEXT}]`}
          multiline
          numberOfLines={4}
          value={reportHandler.text}
          onChangeText={reportHandler.setText}
          placeholder={reportHandler.placeholder}
          placeholderTextColor={designatedColor.TEXT_MUTED}
          editable={reportHandler.isEditable}
          onFocus={reportHandler.handleOnFocus}
          onBlur={reportHandler.handleOnBlur}
        />
        <View style={tw`m-20`}>
          <OutlineButton
            title={t('신고하기')}
            onPress={reportHandler.handleOnPressSubmit}
            color={designatedColor.GRAY3}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default ReportScreen;
