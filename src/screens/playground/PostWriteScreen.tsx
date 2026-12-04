import React, {useEffect, useLayoutEffect} from 'react';
import {
  TextInput,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  SafeAreaView,
} from 'react-native';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import tw from 'twrnc';
import {StackScreenProps} from '@react-navigation/stack';
import {PlaygroundStackParamList} from '../../types';
import CustomText from '../../components/text/CustomText';
import MusicIcon from '../../assets/svg/music.svg';
import usePostWrite from '../../hooks/usePostWrite';
import {logPageView} from '../../utils';
import {IconButton, PostSongListModule} from '../../components';
import DeleteIcon from '../../assets/svg/delete.svg';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

const screenHeight = Dimensions.get('window').height;

type PostWriteScreenProps = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND_POST_WRITE
>;

function PostWriteScreen(props: PostWriteScreenProps) {
  const postWriteHandler = usePostWrite({navigation: props.navigation});
  // 네비게이션 옵션 설정

  useEffect(() => {
    logPageView(props.route.name);
  }, []);

  useLayoutEffect(() => {
    props.navigation.setOptions({
      headerLeft: () => (
        <IconButton
          onPress={postWriteHandler.handleOnPressClose}
          Icon={DeleteIcon}
          size={28}
        />
      ),
      headerRight: () => (
        <TouchableOpacity onPress={postWriteHandler.handleOnPressComplete}>
          <CustomText style={tw`text-[${designatedColor.TEXT}] mr-4`}>
            완료
          </CustomText>
        </TouchableOpacity>
      ),
    });
  }, [props.navigation, postWriteHandler.handleOnPressComplete]);

  return (
    <SafeAreaView
      style={[
        tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`,
        // Platform.OS === 'ios' && {
        //   // paddingTop: insets.top,
        //   // // paddingBottom: 80,
        //   paddingBottom: insets.bottom,
        //   // paddingLeft: insets.left,
        //   // paddingRight: insets.right,
        // },
      ]}>
      <ScrollView
        contentContainerStyle={[
          tw`px-4 pt-4 pb-16`,
          {minHeight: screenHeight + 100},
        ]} // 여백 및 추가 height 설정
        showsVerticalScrollIndicator={true}>
        <TextInput
          cursorColor={designatedColor.ACCENT}
          style={tw`text-[${designatedColor.TEXT}] border-b border-[${designatedColor.GRAY5}] pb-2 mb-4 text-[16px]`}
          placeholder="제목"
          placeholderTextColor={designatedColor.TEXT_MUTED}
          value={postWriteHandler.title}
          onChangeText={postWriteHandler.setTitle}
        />
        <TouchableOpacity
          style={[tw`flex-row p-3 items-center`]}
          onPress={postWriteHandler.handleOnPressSongAddition}>
          <MusicIcon width={20} height={20} />
          <CustomText style={tw`text-[${designatedColor.GRAY1}] ml-2 mb-1`}>
            플레이리스트 추가하기
          </CustomText>
        </TouchableOpacity>
        <TextInput
          cursorColor={designatedColor.ACCENT}
          style={[
            tw`text-[${designatedColor.TEXT}] pb-2 mb-10 text-[14px]`,
            {minHeight: 150, textAlignVertical: 'top'},
          ]}
          placeholder="내용을 입력해보세요."
          placeholderTextColor={designatedColor.TEXT_MUTED}
          value={postWriteHandler.contents}
          onChangeText={postWriteHandler.setContents}
          multiline
        />
        <PostSongListModule
          onPressSongAddition={postWriteHandler.handleOnPressSongAddition}
        />
      </ScrollView>

      {/* <View
        style={tw`flex-row justify-evenly border border-t-[${designatedColor.GRAY5}] absolute bottom-0 w-full bg-[${designatedColor.BACKGROUND_BLACK}] justify-start`}>
        <View
          style={[
            Platform.OS === 'ios' && {
              marginBottom: insets.bottom,
            },
          ]}>
          <TouchableOpacity
            style={[tw`flex-row p-3 items-center`]}
            onPress={postWriteHandler.handleOnPressSongAddition}>
            <MusicIcon width={20} height={20} />
            <CustomText style={tw`text-[${designatedColor.GRAY1}] ml-2`}>
              플레이리스트 추가
            </CustomText>
          </TouchableOpacity>
        </View>
      </View> */}
    </SafeAreaView>
  );
}

export default PostWriteScreen;
