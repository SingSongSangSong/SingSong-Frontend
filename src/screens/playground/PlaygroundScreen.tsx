import React, {useCallback, useEffect, useState} from 'react';
import {RefreshControl, ScrollView, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import {useFocusEffect} from '@react-navigation/native';
import {useQueryClient} from '@tanstack/react-query';
import {StackScreenProps} from '@react-navigation/stack';
import {designatedColor, playgroundStackNavigations} from '../../constants';
import usePlayground from '../../hooks/usePlayground';
import useGuestLogin from '../../hooks/useGuestLogin';
import {PlaygroundStackParamList} from '../../types';
import CustomText from '../../components/text/CustomText';
import {PostItem} from '../../components';
import {PlaygroundGameCards} from '../../components/module/PlaygroundGameCards';
import {logPageView} from '../../utils';

type PlaygroundScreenProps = StackScreenProps<
  PlaygroundStackParamList,
  typeof playgroundStackNavigations.PLAYGROUND
>;

// 놀이터 허브: 출석 칩 · 월드컵 사진 캐러셀 · 뽑기 머신 · 퀴즈/카드 칸 · 커뮤니티 최근 글 3개
function PlaygroundScreen(props: PlaygroundScreenProps) {
  const {posts, handleOnPressPost, isLengthZero, postsError, refetchPosts} =
    usePlayground({navigation: props.navigation});
  const {isGuest, goLogin} = useGuestLogin();
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  // 글 쓰고 돌아오면 미리보기를 새로 읽는다
  useFocusEffect(
    useCallback(() => {
      refetchPosts();
    }, [refetchPosts]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refetchPosts(),
        qc.invalidateQueries({queryKey: ['quizToday']}),
        qc.invalidateQueries({queryKey: ['weeklyPlaylists']}),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    logPageView(props.route.name);
  }, []);

  return (
    <ScrollView
      style={tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`}
      contentContainerStyle={tw`pb-32`}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={designatedColor.VIOLET}
          accessibilityLabel="새로고침"
        />
      }>
      <PlaygroundGameCards
        navigation={props.navigation}
        isGuest={isGuest}
        goLogin={goLogin}
      />
      <View style={tw`pt-6`}>
        <View style={tw`flex-row justify-between items-center px-4`}>
          <CustomText
            style={tw`text-[${designatedColor.TEXT}] text-[20px] font-bold`}>
            커뮤니티
          </CustomText>
          <TouchableOpacity
            onPress={() =>
              props.navigation.push(
                playgroundStackNavigations.PLAYGROUND_COMMUNITY,
              )
            }
            accessibilityRole="button"
            accessibilityLabel="커뮤니티 전체 보기"
            hitSlop={{top: 12, bottom: 12, left: 12, right: 12}}>
            <CustomText style={tw`text-[${designatedColor.VIOLET}]`}>
              전체 보기 ›
            </CustomText>
          </TouchableOpacity>
        </View>
        {postsError || isLengthZero || (posts && posts.length === 0) ? (
          <CustomText
            style={tw`text-[${designatedColor.TEXT_MUTED}] px-4 py-4`}>
            {postsError ? '불러오지 못했어요' : '아직 글이 없어요'}
          </CustomText>
        ) : null}
        {(posts ?? []).slice(0, 3).map(p => (
          <PostItem
            key={p.postId}
            postId={p.postId}
            title={p.title}
            content={p.content}
            createdAt={p.createdAt}
            nickname={p.nickname}
            commentCount={p.commentCount}
            likes={p.likes}
            onPressPost={() =>
              handleOnPressPost(
                p.postId,
                p.title,
                p.content,
                p.createdAt,
                p.nickname,
                p.likes,
                p.commentCount,
              )
            }
          />
        ))}
      </View>
    </ScrollView>
  );
}

export default PlaygroundScreen;
