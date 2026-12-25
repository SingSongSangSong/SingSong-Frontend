import React, {useEffect} from 'react';
import {
  ActivityIndicator,
  FlatList,
  View,
  Platform,
  Modal,
  TouchableWithoutFeedback,
} from 'react-native';
import {StackScreenProps} from '@react-navigation/stack';
import tw from 'twrnc';
import {
  Comment,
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
import useComment from '../../hooks/useComment';
import useKeyboardHeight from '../../hooks/useKeyboardHeight';
import {
  CommentKeyboard,
  CommentItem,
  CustomModal,
  TextButton,
} from '../../components';
// import Modal from 'react-native-modal';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import CustomText from '../../components/text/CustomText';
import {logTrack} from '../../utils';
import {EmptyState} from '../../components/message/EmptyState';
import {t} from '../../i18n';

type CommentScreenProps =
  | StackScreenProps<
      KeepStackParamList,
      typeof keepStackNavigations.KEEP_COMMENT
    >
  | StackScreenProps<HomeStackParamList, typeof homeStackNavigations.COMMENT>
  | StackScreenProps<
      SearchStackParamList,
      typeof searchStackNavigations.SEARCH_COMMENT
    >;

function CommentScreen(props: CommentScreenProps) {
  const songNumber = props.route?.params?.songNumber; // 초기 카테고리
  const songId = props.route?.params?.songId;

  const commentHandler = useComment(songNumber, songId);

  useEffect(() => {
    console.log('comment screen!');
  }, []);

  const handleOnPressRecomment = (comment: Comment) => {
    logTrack('comment_recomment_button_click');
    if ('navigate' in props.navigation) {
      if (props.route.name === keepStackNavigations.KEEP_COMMENT) {
        // KeepStack에서 왔을 때
        (
          props.navigation as StackScreenProps<KeepStackParamList>['navigation']
        ).push(keepStackNavigations.KEEP_RECOMMENT, {comment});
      } else if (props.route.name === homeStackNavigations.COMMENT) {
        // HomeStack에서 왔을 때 처리
        (
          props.navigation as StackScreenProps<HomeStackParamList>['navigation']
        ).push(homeStackNavigations.RECOMMENT, {comment});
      } else if (props.route.name === searchStackNavigations.SEARCH_COMMENT) {
        (
          props.navigation as StackScreenProps<SearchStackParamList>['navigation']
        ).push(searchStackNavigations.SEARCH_RECOMMENT, {comment});
      }
    }
  };

  const handleOnPressReport = () => {
    commentHandler.setIsModalVisible(false);
    commentHandler.setIsWriter(false);
    commentHandler.setIsKeyboardVisible(true);
    const reportParams = {
      reportCommentId: commentHandler.reportCommentId,
      reportSubjectMemberId: commentHandler.reportSubjectMemberId,
    };

    if ('navigate' in props.navigation) {
      if (props.route.name === keepStackNavigations.KEEP_COMMENT) {
        // KeepStack에서 왔을 때
        (
          props.navigation as StackScreenProps<KeepStackParamList>['navigation']
        ).push(keepStackNavigations.KEEP_REPORT, reportParams);
      } else if (props.route.name === homeStackNavigations.COMMENT) {
        // HomeStack에서 왔을 때 처리
        (
          props.navigation as StackScreenProps<HomeStackParamList>['navigation']
        ).push(homeStackNavigations.REPORT, reportParams);
      } else if (props.route.name === searchStackNavigations.SEARCH_COMMENT) {
        (
          props.navigation as StackScreenProps<SearchStackParamList>['navigation']
        ).push(searchStackNavigations.SEARCH_REPORT, reportParams);
      }
    }
  };

  const renderCommentItem = ({item}: {item: Comment}) => (
    <View style={tw`px-2`}>
      <CommentItem
        commentId={item.commentId}
        content={item.content}
        createdAt={item.createdAt}
        isLiked={item.isLiked}
        likes={item.likes}
        isRecomment={item.isRecomment}
        memberId={item.memberId}
        nickname={item.nickname}
        parentCommentId={item.parentCommentId}
        recomments={item.recomments}
        songId={item.songId}
        onPressRecomment={() => handleOnPressRecomment(item)}
        onPressMoreInfo={() =>
          commentHandler.handleOnPressMoreInfo(
            item.commentId,
            item.memberId,
            item.isWriter || false,
          )
        }
        onPressLikeButton={() =>
          commentHandler.handleOnPressLikeButton(item.commentId)
        }
        isVisibleRecomment={true}
        recommentCount={commentHandler.getRecommentCount(item.commentId)}
      />
    </View>
  );

  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  // const {width} = useWindowDimensions();

  return (
    <View
      style={[
        tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`,
        // iOS: 키보드가 뜨면 그 위로, 아니면 홈 표시줄 위로 입력창을 올린다. 안드는 화면이 이미 키보드·내비 바 위에서 끝나 0.
        {
          paddingBottom:
            keyboardHeight || (Platform.OS === 'ios' ? insets.bottom : 0),
        },
      ]}>
      <View style={tw`flex-1`}>
        {!commentHandler.isLoading ? (
          <FlatList
            data={commentHandler.orderedComments}
            renderItem={renderCommentItem}
            keyExtractor={item => item.commentId.toString()}
            ListEmptyComponent={
              <View style={tw`w-full h-full justify-center items-center`}>
                <View style={tw`flex-1 justify-center items-center`}>
                  <EmptyState message={t('댓글이 없어요')} />
                </View>
              </View>
            }
            contentContainerStyle={[tw`flex-grow`, {paddingBottom: 20}]}
          />
        ) : (
          <View style={tw`flex-1 justify-center items-center`}>
            <ActivityIndicator size="small" color={designatedColor.VIOLET} />
          </View>
        )}
      </View>
      <View style={tw`w-full`}>
        {commentHandler.isKeyboardVisible && (
          <CommentKeyboard
            onSendPress={commentHandler.handleOnPressSendButton}
          />
        )}
      </View>

      {/* <Modal
        animationType="fade"
        transparent={true}
        visible={commentHandler.isModalVisible}
        onRequestClose={() => {
          commentHandler.setIsKeyboardVisible(true);
          commentHandler.setIsModalVisible(false);
        }}
        // style={[
        //   {
        //     justifyContent: 'flex-end',
        //     margin: 0,
        //   },
        //   Platform.OS == 'ios' && {paddingBottom: insets.bottom},
        // ]}
      >
        <TouchableWithoutFeedback
          onPress={() => commentHandler.setIsModalVisible(false)}>
          <View style={tw`flex-1 bg-[rgba(0,0,0,0.5)] justify-end`}>
            <TouchableWithoutFeedback>
              <Text style={tw`text-[${designatedColor.TEXT}] font-bold text-xl my-4`}>댓글</Text>
              <View
                style={tw`items-start border-b border-[${designatedColor.GRAY4}] py-4`}>
                <View style={tw`mb-3`}>
                  <TextButton
                    title="신고하기"
                    onPress={handleOnPressReport}
                    color={designatedColor.TEXT}
                    size={4}
                  />
                </View>
                <View style={tw`mt-3`}>
                  <TextButton
                    title="차단하기"
                    onPress={() => {
                      commentHandler.handleOnPressBlacklistForIOS();
                      // commentHandler.setIsModalVisible(false);
                      // setTimeout(() => {
                      //   commentHandler.setIsBlacklist(true); // 두 번째 모달 열기
                      // }, 300);
                      // // commentHandler.setIsBlacklist(true);
                      // console.log('차단하기');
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
                    commentHandler.setIsKeyboardVisible(true);
                    commentHandler.setIsModalVisible(false);
                  }}
                  color={designatedColor.TEXT}
                  size={4}
                />
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal> */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={commentHandler.isModalVisible}
        onRequestClose={() => {
          commentHandler.setIsKeyboardVisible(true);
          commentHandler.setIsModalVisible(false);
          commentHandler.setIsWriter(false);
        }}
        style={[
          {
            justifyContent: 'flex-end',
            margin: 0,
          },
          Platform.OS == 'ios' && {paddingBottom: insets.bottom + 20},
        ]}>
        <TouchableWithoutFeedback
          onPress={() => {
            commentHandler.setIsModalVisible(false);
            commentHandler.setIsWriter(false);
          }}>
          <View style={tw`flex-1 bg-[rgba(0,0,0,0.5)] justify-end`}>
            <TouchableWithoutFeedback>
              {/* View로 감싸서 여러 자식을 포함 */}
              <SafeAreaView
                edges={['bottom']}
                style={tw`bg-[${designatedColor.BG}] rounded-t-xl overflow-hidden`}>
                <CustomText
                  style={tw`text-[${designatedColor.TEXT}] font-bold text-xl my-4 px-4`}>
                  {t('댓글')}
                </CustomText>
                <View
                  style={tw`items-start border-b border-[${designatedColor.GRAY4}] py-4`}>
                  {commentHandler.isWriter && (
                    <View style={tw`mb-3`}>
                      <TextButton
                        title={t('삭제하기')}
                        onPress={commentHandler.handleOnPressDeleteComment}
                        color={designatedColor.TEXT}
                        size={4}
                      />
                    </View>
                  )}
                  <View style={tw`my-3`}>
                    <TextButton
                      title={t('신고하기')}
                      onPress={handleOnPressReport}
                      color={designatedColor.TEXT}
                      size={4}
                    />
                  </View>
                  <View style={tw`mt-3`}>
                    <TextButton
                      title={t('차단하기')}
                      onPress={() => {
                        commentHandler.handleOnPressBlacklistForIOS();
                        // commentHandler.setIsModalVisible(false);
                        // setTimeout(() => {
                        //   commentHandler.setIsBlacklist(true); // 두 번째 모달 열기
                        // }, 300);
                        // // commentHandler.setIsBlacklist(true);
                        // console.log('차단하기');
                      }}
                      color={designatedColor.TEXT}
                      size={4}
                    />
                  </View>
                </View>
                <View style={tw`py-4`}>
                  <TextButton
                    title={t('닫기')}
                    onPress={() => {
                      commentHandler.setIsKeyboardVisible(true);
                      commentHandler.setIsModalVisible(false);
                      commentHandler.setIsWriter(false);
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
        visible={commentHandler.isBlacklist}
        onClose={() => commentHandler.setIsBlacklist(false)}
        message={t(
          '사용자를 차단하면 이 사용자의 댓글과 활동이 숨겨집니다.\n차단하시겠습니까?',
        )}
        onConfirm={commentHandler.handleOnPressBlacklist}
        onCancel={() => commentHandler.setIsBlacklist(false)}
        confirmText={t('차단')}
        cancelText={t('취소')}
      />
    </View>
  );
}

export default CommentScreen;
