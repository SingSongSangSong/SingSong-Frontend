import React, {useEffect} from 'react';
import {Modal, Platform, TouchableWithoutFeedback, View} from 'react-native';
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
import {
  CommentKeyboard,
  CustomModal,
  Recommentlist,
  TextButton,
} from '../../components';
import useRecomment from '../../hooks/useRecomment';
import useKeyboardHeight from '../../hooks/useKeyboardHeight';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import CustomText from '../../components/text/CustomText';
import {logPageView} from '../../utils';
import {EmptyState} from '../../components/message/EmptyState';

type RecommentScreenProps =
  | StackScreenProps<
      KeepStackParamList,
      typeof keepStackNavigations.KEEP_RECOMMENT
    >
  | StackScreenProps<HomeStackParamList, typeof homeStackNavigations.RECOMMENT>
  | StackScreenProps<
      SearchStackParamList,
      typeof searchStackNavigations.SEARCH_RECOMMENT
    >;

function RecommentScreen(props: RecommentScreenProps) {
  const commentId = props.route?.params?.comment.commentId; // 초기 카테고리
  const recommentHandler = useRecomment(commentId);

  useEffect(() => {
    logPageView(props.route.name);
  }, []);

  const handleOnPressReport = () => {
    recommentHandler.setIsModalVisible(false);
    recommentHandler.setIsKeyboardVisible(true);
    recommentHandler.setIsWriter(false);
    const reportParams = {
      reportCommentId: recommentHandler.reportCommentId,
      reportSubjectMemberId: recommentHandler.reportSubjectMemberId,
    };

    if ('navigate' in props.navigation) {
      if (props.route.name === keepStackNavigations.KEEP_RECOMMENT) {
        // KeepStack에서 왔을 때
        (
          props.navigation as StackScreenProps<KeepStackParamList>['navigation']
        ).push(keepStackNavigations.KEEP_REPORT, reportParams);
      } else if (props.route.name === homeStackNavigations.RECOMMENT) {
        // HomeStack에서 왔을 때 처리
        (
          props.navigation as StackScreenProps<HomeStackParamList>['navigation']
        ).push(homeStackNavigations.REPORT, reportParams);
      } else if (props.route.name === searchStackNavigations.SEARCH_RECOMMENT) {
        // SearchStack에서 왔을 때 처리
        (
          props.navigation as StackScreenProps<SearchStackParamList>['navigation']
        ).push(searchStackNavigations.SEARCH_REPORT, reportParams);
      }
    }
  };

  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();

  return (
    <SafeAreaView
      style={[
        tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`,
        // iOS 키보드 위로 답글 입력창을 올린다(SafeAreaView가 아래 여백을 이미 더함)
        {paddingBottom: keyboardHeight && keyboardHeight - insets.bottom},
      ]}>
      <View
        style={[
          tw`flex-1`,
          Platform.OS == 'ios' && {
            paddingTop: 5,
            paddingBottom: insets.bottom + 40,
          },
        ]}>
        {recommentHandler.parentComment ? (
          <Recommentlist
            parentComment={recommentHandler.parentComment} //comments[commentId]
            recomments={recommentHandler.orderedRecomments} //recomments[commentId]
            onPressMoreInfo={recommentHandler.handleOnPressMoreInfo}
            onPressCommentLikeButton={
              recommentHandler.handleOnPressCommentLikeButton
            }
            onPressRecommentLikeButton={
              recommentHandler.handleOnPressRecommentLikeButton
            }
          />
        ) : (
          <View style={tw`flex-1 justify-center items-center`}>
            <EmptyState message="답글이 없어요" />
          </View>
        )}
      </View>

      {recommentHandler.isKeyboardVisible && (
        <View style={tw`w-full justify-end m-0`}>
          <CommentKeyboard
            onSendPress={recommentHandler.handleOnPressSendButton}
            text="답글"
          />
        </View>
      )}

      <Modal
        animationType="fade"
        transparent={true}
        visible={recommentHandler.isModalVisible}
        onRequestClose={() => {
          recommentHandler.setIsKeyboardVisible(true);
          recommentHandler.setIsModalVisible(false);
          recommentHandler.setIsWriter(false);
        }}
        style={[
          {justifyContent: 'flex-end', margin: 0},
          Platform.OS === 'ios' && {paddingBottom: insets.bottom + 20},
        ]}>
        <TouchableWithoutFeedback
          onPress={() => {
            recommentHandler.setIsModalVisible(false);
            recommentHandler.setIsWriter(false);
            // recommentHandler.setIsKeyboardVisible(true);
          }}>
          <View style={tw`flex-1 bg-[rgba(0,0,0,0.5)] justify-end`}>
            <TouchableWithoutFeedback>
              <SafeAreaView
                edges={['bottom']}
                style={tw`bg-[${designatedColor.BG}] rounded-t-xl overflow-hidden`}>
                <CustomText
                  style={tw`text-[${designatedColor.TEXT}] font-bold text-xl my-4 px-4`}>
                  답글
                </CustomText>
                <View
                  style={tw`items-start border-b border-[${designatedColor.GRAY4}] py-4`}>
                  {recommentHandler.isWriter && (
                    <View style={tw`mb-3`}>
                      <TextButton
                        title="삭제하기"
                        onPress={recommentHandler.handleOnPressDeleteRecomment}
                        color={designatedColor.TEXT}
                        size={4}
                      />
                    </View>
                  )}
                  <View style={tw`my-3`}>
                    <TextButton
                      title="신고하기"
                      onPress={handleOnPressReport}
                      color={designatedColor.TEXT}
                      size={4}
                    />
                  </View>
                  <View style={tw`my-3`}>
                    <TextButton
                      title="차단하기"
                      onPress={() => {
                        recommentHandler.handleOnPressBlacklistForIOS();
                      }}
                      color={designatedColor.TEXT}
                      size={4}
                    />
                  </View>
                </View>
                <View style={tw`py-4`}>
                  <TextButton
                    title="닫기"
                    onPress={() => {
                      recommentHandler.setIsKeyboardVisible(true);
                      recommentHandler.setIsModalVisible(false);
                      recommentHandler.setIsWriter(false);
                    }}
                    color={designatedColor.TEXT}
                    size={4}
                  />
                </View>
              </SafeAreaView>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      <CustomModal
        visible={recommentHandler.isBlacklist}
        onClose={() => recommentHandler.setIsBlacklist(false)}
        message={
          '사용자를 차단하면 이 사용자의 댓글과 활동이 숨겨집니다.\n차단하시겠습니까?'
        }
        onConfirm={recommentHandler.handleOnPressBlacklist}
        onCancel={() => recommentHandler.setIsBlacklist(false)}
        confirmText="차단"
        cancelText="취소"
      />
    </SafeAreaView>
  );
}

export default RecommentScreen;
