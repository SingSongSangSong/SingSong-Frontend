import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {ActivityIndicator, TouchableOpacity, View} from 'react-native';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import tw from 'twrnc';
import usePlayground from '../../hooks/usePlayground';
import useGuestLogin from '../../hooks/useGuestLogin';
import {StackScreenProps} from '@react-navigation/stack';
import {PlaygroundStackParamList} from '../../types';
import CustomText from '../../components/text/CustomText';
import SangSongIcon from '../../assets/svg/sangsong2.svg';
// import SearchIcon from '../../assets/svg/search.svg';
import PencilIcon from '../../assets/svg/pencil.svg';
import RefreshIcon from '../../assets/svg/refresh.svg';
import {PostList} from '../../components';
import {PlaygroundGameCards} from '../../components/module/PlaygroundGameCards';
import {useFocusEffect} from '@react-navigation/native';
import {logPageView} from '../../utils';
import MoreVerticalIcon from '../../assets/svg/moreVertical.svg';
import Popover from 'react-native-popover-view';
import {EmptyState} from '../../components/message/EmptyState';

type PlaygroundScreenProps = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND
>;

function PlaygroundScreen(props: PlaygroundScreenProps) {
  const playgroundHandler = usePlayground({navigation: props.navigation});
  const {isGuest, goLogin} = useGuestLogin();
  // 게스트는 글을 쓸 수 없어 로그인으로 보낸다
  const handleOnPressWrite = isGuest
    ? goLogin
    : playgroundHandler.handleOnPressWritePost;
  const writeLabel = isGuest ? '로그인하고 글쓰기' : '글쓰기';

  const gameCards = <PlaygroundGameCards navigation={props.navigation} />;

  useEffect(() => {
    logPageView(props.route.name);
  }, []);

  useFocusEffect(
    useCallback(() => {
      // console.log('focus');
      if (playgroundHandler.isFetching) {
        playgroundHandler.focusOnRefresh();
      }
    }, [playgroundHandler.isFetching]),
  );

  const [isVisible, setIsVisible] = useState<boolean>(false);
  // any: react-native-popover-view types still expect a class-component ref
  const iconRef = useRef<any>(null); // MoreVerticalIcon의 위치를 참조할 ref 생성

  useLayoutEffect(() => {
    props.navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          ref={iconRef}
          onPress={() => {
            setIsVisible(true);
            // console.log('more button clicked');
          }}
          style={tw`p-2 px-4`}
          activeOpacity={0.8}>
          <MoreVerticalIcon
            color={designatedColor.TEXT}
            width={20}
            height={20}
          />
        </TouchableOpacity>
      ),
    });
  }, [props.navigation]);

  return (
    <View
      style={[
        tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}] justify-center items-center`,
      ]}>
      <Popover
        statusBarTranslucent={false}
        isVisible={isVisible}
        onRequestClose={() => setIsVisible(false)}
        from={iconRef} // Popover를 MoreVerticalIcon에서 시작하도록 설정
        arrowSize={{width: 0, height: 0}}
        popoverStyle={{width: 150}}
        // placement="bottom" // 팝업이 아이콘 아래쪽에 위치
        // showArrow={false}
        // arrowStyle={tw`bg-[${designatedColor.BACKGROUND_BLACK}]`}
      >
        <View style={tw`bg-[${designatedColor.BACKGROUND_BLACK}]`}>
          <TouchableOpacity
            style={tw`p-4`}
            onPress={() => {
              playgroundHandler.onRefresh();
              setIsVisible(false);
            }}>
            <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
              새로고침
            </CustomText>
          </TouchableOpacity>

          <TouchableOpacity
            style={tw`p-4`}
            onPress={() => {
              setIsVisible(false);
              handleOnPressWrite();
            }}>
            <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
              {writeLabel}
            </CustomText>
          </TouchableOpacity>
        </View>
      </Popover>
      {/* 로딩 중 */}
      {playgroundHandler.isFetchingPosts ? (
        <ActivityIndicator size="large" color={designatedColor.VIOLET} />
      ) : playgroundHandler.postsError ? (
        // 에러 발생 시
        <>
          <View style={tw`w-full`}>{gameCards}</View>
          <View style={tw`items-center`}>
            <SangSongIcon width={100} height={100} />
            <CustomText
              style={tw`text-[${designatedColor.GRAY3}] text-[18px] mt-4 font-bold items-center`}>
              게시글을 불러오는 중 오류가 발생했어요.
            </CustomText>
            <CustomText
              style={tw`text-[${designatedColor.GRAY3}] text-[18px] mt-4 mb-12 font-bold items-center`}>
              다시 시도해주세요
            </CustomText>
          </View>
        </>
      ) : playgroundHandler.posts && playgroundHandler.posts.length > 0 ? (
        // 게시글이 있는 경우
        <>
          <View style={tw`flex-1 w-full`}>
            <PostList
              posts={playgroundHandler.posts!}
              handleOnPressPost={playgroundHandler.handleOnPressPost}
              handleRefreshPost={playgroundHandler.handleDownRefreshPosts}
              onRefresh={playgroundHandler.onRefresh}
              isLoading={playgroundHandler.isLoading}
              refreshing={playgroundHandler.refreshing}
              ListHeaderComponent={gameCards}
            />
          </View>
          <TouchableOpacity
            onPress={handleOnPressWrite}
            style={[
              tw`bg-[${designatedColor.VIOLET}] pl-4 pr-5 py-2 rounded-[14px]`,
              tw`absolute bottom-4`,
            ]}
            activeOpacity={0.9}>
            <View style={tw`flex-row items-center`}>
              <PencilIcon
                color={designatedColor.ON_ACCENT}
                width={20}
                height={20}
              />
              <CustomText style={tw`text-[${designatedColor.ON_ACCENT}] ml-1`}>
                {writeLabel}
              </CustomText>
            </View>
          </TouchableOpacity>
        </>
      ) : playgroundHandler.isLengthZero ? (
        // 게시글이 없는 경우
        <>
          <View style={tw`w-full`}>{gameCards}</View>
          <View style={tw`items-center mt-4 mb-12`}>
            <EmptyState
              message="아직 작성된 게시글이 없어요"
              character="sangsong"
            />
            <TouchableOpacity
              onPress={handleOnPressWrite}
              style={tw`bg-[${designatedColor.VIOLET}] pl-4 pr-5 py-2 rounded-[14px] mt-5`}
              activeOpacity={0.9}>
              <View style={tw`flex-row items-center`}>
                <PencilIcon
                  color={designatedColor.ON_ACCENT}
                  width={20}
                  height={20}
                />
                <CustomText
                  style={tw`text-[${designatedColor.ON_ACCENT}] ml-1`}>
                  {writeLabel}
                </CustomText>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={playgroundHandler.focusOnRefresh}
              style={tw`bg-[${designatedColor.SURFACE}] pl-4 pr-5 py-2 rounded-[10px] mt-5`}
              activeOpacity={0.9}>
              <View style={tw`flex-row items-center`}>
                {/* <PencilIcon width={20} height={20} /> */}
                <RefreshIcon width={12} height={12} />
                <CustomText style={tw`text-[${designatedColor.VIOLET}] ml-1`}>
                  새로고침
                </CustomText>
              </View>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <View />
      )}
    </View>
  );
}

export default PlaygroundScreen;
