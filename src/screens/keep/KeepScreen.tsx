import React, {useEffect, useState} from 'react';
import {StackScreenProps} from '@react-navigation/stack';
import {
  View,
  Platform,
  TouchableOpacity,
  Modal,
  TouchableWithoutFeedback,
  ScrollView,
  KeyboardAvoidingView,
} from 'react-native';
import {
  AddTextButton,
  // AiSongCardModule,
  KeepSongsV2List,
} from '../../components';
import tw from 'twrnc';
import {
  ExploreSong,
  KeepListItem,
  KeepListSlots,
  KeepStackParamList,
} from '../../types';
import {fullSlots, slotsFromError} from '../../utils/keepSlots';
import {
  designatedColor,
  keepStackNavigations,
  mainTabNavigations,
  playgroundStackNavigations,
} from '../../constants';
import useKeep from '../../hooks/useKeep';
import useGuestLogin from '../../hooks/useGuestLogin';
import {logButtonClick, showToast} from '../../utils';
import * as amplitude from '@amplitude/analytics-react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import CustomText from '../../components/text/CustomText';
import ArrowBottomIcon from '../../assets/svg/arrowBottom.svg';
import CheckFilled2Icon from '../../assets/svg/CheckFilled2.svg';
import {EmptyState} from '../../components/message/EmptyState';
import KeepListNameSheet, {
  KeepListNameForm,
} from '../../components/message/KeepListNameSheet';
import {KeepListChips} from '../../components/module/keep/KeepListChips';
import {PublicKeepListBrowse} from '../../components/module/keep/PublicKeepListBrowse';
import {SungSongs} from '../../components/module/keep/SungSongs';
import {KeepListRecommend} from '../../components/module/keep/KeepListRecommend';
import {InlineBanner} from '../../components/ads/InlineBanner';
import {t} from '../../i18n';

type KeepScreenProps = StackScreenProps<
  KeepStackParamList,
  typeof keepStackNavigations.KEEP
>;

function KeepScreen(props: KeepScreenProps) {
  const keepHandler = useKeep();
  const {isGuest, goLogin} = useGuestLogin('keep_list');
  const [tab, setTab] = useState<'mine' | 'sung' | 'browse'>('mine');
  const {setParams} = props.navigation;
  useEffect(() => {
    setParams({hideEdit: tab !== 'mine'});
  }, [tab, setParams]);
  const [creating, setCreating] = useState(false);
  const [limit, setLimit] = useState<KeepListSlots | null>(null);
  const [menuItem, setMenuItem] = useState<KeepListItem | null>(null);
  // iOS는 닫히는 Modal과 같은 때 새 Modal을 띄우지 못해서, 메뉴 Modal 안의 내용만 바꾼다
  const [menuStep, setMenuStep] = useState<'menu' | 'rename' | 'delete'>(
    'menu',
  );
  const openMenu = (l: KeepListItem) => {
    setMenuStep('menu');
    setMenuItem(l);
  };
  const closeMenu = () => setMenuItem(null);

  const onRecommendPress = (s: ExploreSong) =>
    _onSongPress(
      s.songId,
      s.songNumber,
      s.songName,
      s.singerName,
      s.album,
      s.melonLink || '',
      s.isMr,
      s.isLive || false,
      s.lyricsVideoId || '',
    );

  const recommend =
    keepHandler.selectedId !== null ? (
      <KeepListRecommend
        key={keepHandler.selectedId}
        keepListId={keepHandler.selectedId}
        onPressSong={onRecommendPress}
        onPressPlaylist={p =>
          p.kind === 'weekly'
            ? props.navigation
                .getParent()
                ?.navigate(mainTabNavigations.PLAYGROUND, {
                  screen: playgroundStackNavigations.PLAYGROUND_PLAYLIST,
                  initial: false, // 스택을 [놀이터, 플리 상세]로 만들어 뒤로가기가 놀이터로 가게 한다
                  params: {playlistId: p.id},
                })
            : props.navigation.push(keepStackNavigations.KEEP_PUBLIC_LIST, {
                keepListId: p.id,
              })
        }
      />
    ) : null;

  const _onSongPress = (
    songId: number,
    songNumber: number,
    songName: string,
    singerName: string,
    album: string,
    melonLink: string,
    isMr: boolean,
    isLive: boolean,
    lyricsVideoId: string,
  ) => {
    logButtonClick('keep_song_button_click');
    amplitude.track('keep_song_button_click');
    props.navigation.push(keepStackNavigations.KEEP_SONG_DETAIL, {
      songId: songId,
      songNumber: songNumber,
      songName: songName,
      singerName: singerName,
      album: album || '',
      melonLink: melonLink,
      isMr: isMr,
      isLive: isLive,
      lyricsVideoId: lyricsVideoId || '',
    });
  };

  // const handleOnPressAiTotalButton = () => {
  //   logTrack('ai_recommendation_total_button_click');
  //   props.navigation.navigate(keepStackNavigations.KEEP_AI_RECOMMENDATION);
  //   // console.log('AI 추천 전체보기 버튼 클릭');
  // };

  // const handleOnSongPress = (
  //   songId: number,
  //   songNumber: number,
  //   songName: string,
  //   singerName: string,
  //   album: string,
  //   melonLink: string,
  //   isMr: boolean,
  //   isLive: boolean,
  //   lyricsVideoId: string,
  // ) => {
  //   amplitude.track('preview_song_button_click');
  //   logButtonClick('preview_song_button_click');
  //   props.navigation.navigate({
  //     key: 'MyUniqueKeyForSongDetail',
  //     name: keepStackNavigations.KEEP_SONG_DETAIL,
  //     params: {
  //       songId: songId,
  //       songNumber: songNumber,
  //       songName: songName,
  //       singerName: singerName,
  //       album: album || '',
  //       melonLink: melonLink,
  //       isMr: isMr,
  //       isLive: isLive,
  //       lyricsVideoId: lyricsVideoId || '',
  //     },
  //   });
  // };

  const insets = useSafeAreaInsets();

  const showFilter = (filter: string) => {
    switch (filter) {
      case 'alphabet':
        return t('가나다순');
      case 'recent':
        return t('최신순');
      case 'old':
        return t('오래된순');
      default:
        return filter; // 다른 값은 그대로 반환
    }
  };

  const renderHeader = () => {
    return (
      // <AiSongCardModule
      //   onPressTotalButton={handleOnPressAiTotalButton}
      //   onPressSongButton={handleOnSongPress}
      //   refreshing={keepHandler.refreshing}
      //   isShowed={false}
      // />
      <View />
    );
  };

  return (
    <View
      style={[
        tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`,
        Platform.OS === 'ios' && {
          // paddingBottom: 80,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}>
      <View style={tw`flex-row px-3 pt-2`}>
        {(
          [
            ['mine', t('내 보관함')],
            ['sung', t('부른 노래')],
            ['browse', t('둘러보기')],
          ] as const
        ).map(([key, label]) => (
          <TouchableOpacity
            key={key}
            testID={`keep-tab-${key}`}
            accessibilityRole="tab"
            accessibilityState={{selected: tab === key}}
            activeOpacity={0.8}
            onPress={() => setTab(key)}
            style={tw`flex-1 items-center pb-2 border-b-2 border-[${
              tab === key ? designatedColor.VIOLET : 'transparent'
            }]`}>
            <CustomText
              style={tw`text-[16px] font-bold text-[${
                tab === key ? designatedColor.TEXT : designatedColor.TEXT_MUTED
              }]`}>
              {label}
            </CustomText>
          </TouchableOpacity>
        ))}
      </View>
      {tab === 'sung' ? (
        <SungSongs
          onPressSong={onRecommendPress}
          onAdd={() =>
            props.navigation.push(keepStackNavigations.KEEP_SUNG_ADDITION)
          }
        />
      ) : tab === 'browse' ? (
        <PublicKeepListBrowse
          onPress={keepListId =>
            props.navigation.push(keepStackNavigations.KEEP_PUBLIC_LIST, {
              keepListId,
            })
          }
        />
      ) : (
        <>
          <KeepListChips
            lists={keepHandler.lists}
            selectedId={keepHandler.selectedId}
            onSelect={keepHandler.selectList}
            onCreate={async () => {
              if (isGuest && !(await goLogin())) {
                return;
              }
              const full = await fullSlots();
              full ? setLimit(full) : setCreating(true);
            }}
            onLongPress={openMenu}
            onMore={openMenu}
            onUnknown={() =>
              props.navigation.push(keepStackNavigations.KEEP_UNKNOWN)
            }
          />
          <View style={tw`flex-1 w-full`}>
            {keepHandler.isFetchingKeep ? (
              <View style={tw`flex-1 justify-center items-center`}>
                {/* <ActivityIndicator size="small" color={designatedColor.VIOLET} /> */}
              </View>
            ) : keepHandler.keepError ? (
              <View style={tw`h-full w-full justify-center items-center`}>
                <CustomText
                  style={tw`text-[${designatedColor.VIOLET2}] font-bold`}>
                  {t('KEEP을 불러오는 중 에러가 발생했어요')}
                </CustomText>
              </View>
            ) : keepHandler.keepList && keepHandler.keepList.length > 0 ? (
              //KEEP이 에러가 발생하지 않은 경우
              // <View>
              //   {keepHandler.keepList && keepHandler.keepList.length > 0 ? (
              <>
                <View
                  style={tw`flex-row justify-between items-center mx-3 py-3`}>
                  <AddTextButton
                    title={t('곡 추가')}
                    onPress={() => {
                      props.navigation.navigate(
                        keepStackNavigations.KEEP_SONG_ADDITION,
                      );
                    }}
                    isCenter={true}
                  />
                  <TouchableOpacity
                    style={tw`flex-row items-center rounded-lg bg-[${designatedColor.GRAY5}] px-2 py-2`}
                    activeOpacity={0.8}
                    onPress={keepHandler.handleOnPressFilter}>
                    <CustomText
                      style={tw`text-[${designatedColor.TEXT}] text-[14px]`}>
                      {showFilter(keepHandler.selectedFilter)}
                    </CustomText>
                    <View style={tw`ml-2`}>
                      <ArrowBottomIcon width={12} height={12} />
                    </View>
                  </TouchableOpacity>
                </View>
                <KeepSongsV2List
                  songs={keepHandler.keepList}
                  handleRefreshKeep={keepHandler.handleDownRefreshKeep}
                  onRefresh={keepHandler.onRefresh}
                  isLoading={keepHandler.isLoading}
                  refreshing={keepHandler.refreshing}
                  onSongPress={_onSongPress}
                  renderHeader={renderHeader}
                  footer={
                    <>
                      {recommend}
                      <InlineBanner />
                    </>
                  }
                />
              </>
            ) : keepHandler.keepList &&
              keepHandler.keepList.length == 0 &&
              keepHandler.isLengthZero ? (
              //   ) : (
              //     <View style={tw`h-full w-full justify-center items-center`}>
              //       <CustomText
              //         style={tw`text-[${designatedColor.VIOLET2}] font-bold`}>
              //         KEEP이 비어있어요
              //       </CustomText>
              //     </View>
              //   )}
              // </View>
              // 추천 줄까지 들어가면 화면보다 길어져 위로 넘친다 — 스크롤로 감싼다
              <ScrollView
                style={tw`flex-1 w-full`}
                contentContainerStyle={tw`flex-grow justify-center py-6`}>
                {/* <AiSongCardModule
              onPressTotalButton={handleOnPressAiTotalButton}
              onPressSongButton={handleOnSongPress}
              refreshing={keepHandler.refreshing}
              isShowed={true}
            /> */}
                <View style={tw`w-full items-center justify-center`}>
                  <EmptyState
                    message={t('보관함이 비어있어요')}
                    character="sangsong"
                  />
                  <CustomText
                    style={tw`text-[${designatedColor.TEXT_MUTED}] text-center px-6 mt-1 mb-6`}>
                    {t(
                      '정확한 추천을 할 수 있도록 보관함에 노래를 추가해주세요',
                    )}
                  </CustomText>
                  <TouchableOpacity
                    style={tw`w-3/5 py-3 rounded-[14px] bg-[${designatedColor.VIOLET}] justify-center items-center`}
                    onPress={() => {
                      props.navigation.navigate(
                        keepStackNavigations.KEEP_SONG_ADDITION,
                      );
                    }}
                    activeOpacity={0.9}>
                    <CustomText
                      style={tw`text-[${designatedColor.ON_ACCENT}] font-bold text-[16px]`}>
                      {t('곡 추가하기')}
                    </CustomText>
                  </TouchableOpacity>
                </View>
                {/* 가운데 정렬 칸 안에 두면 좁아져 글자가 겹친다 */}
                {recommend}
              </ScrollView>
            ) : (
              <View />
            )}
          </View>
          {(creating || limit) && (
            <KeepListNameSheet
              visible
              title={t('새 보관함')}
              limit={limit}
              showPublic
              onSubmit={(name, isPublic) => {
                setCreating(false);
                keepHandler.createList(name, isPublic).catch(e => {
                  const full = slotsFromError(e);
                  full
                    ? setLimit(full)
                    : showToast(t('보관함을 만들 수 없어요'));
                });
              }}
              onClose={() => {
                setCreating(false);
                setLimit(null);
              }}
            />
          )}
          <Modal
            animationType="fade"
            transparent={true}
            visible={menuItem !== null}
            onRequestClose={closeMenu}>
            <TouchableWithoutFeedback onPress={closeMenu}>
              <KeyboardAvoidingView
                behavior="padding"
                style={tw`flex-1 bg-[rgba(0,0,0,0.5)] justify-end`}>
                <TouchableWithoutFeedback>
                  <SafeAreaView
                    edges={['bottom']}
                    style={tw`bg-[${designatedColor.BG}] p-6 rounded-t-xl`}>
                    {menuItem === null ? null : menuStep === 'rename' ? (
                      <KeepListNameForm
                        title={t('이름 바꾸기')}
                        initialName={menuItem.name}
                        onSubmit={name => {
                          keepHandler
                            .renameList(menuItem.keepListId, name)
                            .catch(() => showToast(t('이름을 바꿀 수 없어요')));
                          closeMenu();
                        }}
                      />
                    ) : menuStep === 'delete' ? (
                      <>
                        <CustomText
                          style={tw`text-[${designatedColor.TEXT}] text-[16px] mb-4`}>
                          {t(
                            "'{name}' 보관함을 지울까요? 안의 곡은 다른 보관함에 없으면 보관 해제돼요.",
                            {name: menuItem.name},
                          )}
                        </CustomText>
                        <View style={tw`flex-row`}>
                          <TouchableOpacity
                            style={tw`flex-1 bg-[${designatedColor.LINE_STRONG}] py-3`}
                            onPress={closeMenu}>
                            <CustomText
                              style={tw`text-[${designatedColor.TEXT}] text-center`}>
                              {t('취소')}
                            </CustomText>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={tw`flex-1 bg-[${designatedColor.ACCENT}] py-3`}
                            onPress={() => {
                              keepHandler
                                .deleteList(menuItem.keepListId)
                                .catch(() =>
                                  showToast(t('보관함을 지울 수 없어요')),
                                );
                              closeMenu();
                            }}>
                            <CustomText
                              style={tw`text-[${designatedColor.ON_ACCENT}] text-center`}>
                              {t('확인')}
                            </CustomText>
                          </TouchableOpacity>
                        </View>
                      </>
                    ) : (
                      <>
                        <CustomText
                          style={tw`text-[${designatedColor.TEXT}] text-lg font-bold mb-2`}>
                          {menuItem.name}
                        </CustomText>
                        <TouchableOpacity
                          style={tw`p-3`}
                          onPress={() => setMenuStep('rename')}>
                          <CustomText
                            style={tw`text-[${designatedColor.TEXT}]`}>
                            {t('이름 바꾸기')}
                          </CustomText>
                        </TouchableOpacity>
                        {isGuest === false || menuItem.isPublic ? (
                          <TouchableOpacity
                            testID="keep-menu-public"
                            style={tw`p-3`}
                            onPress={() => {
                              keepHandler
                                .setPublic(
                                  menuItem.keepListId,
                                  !menuItem.isPublic,
                                )
                                .catch(() =>
                                  showToast(t('잠시 후 다시 시도해 주세요')),
                                );
                              closeMenu();
                            }}>
                            <CustomText
                              style={tw`text-[${designatedColor.TEXT}]`}>
                              {menuItem.isPublic
                                ? t('비공개로')
                                : t('공개하기')}
                            </CustomText>
                          </TouchableOpacity>
                        ) : null}
                        {menuItem.isDefault ? null : (
                          <TouchableOpacity
                            style={tw`p-3`}
                            onPress={() => setMenuStep('delete')}>
                            <CustomText
                              style={tw`text-[${designatedColor.TEXT}]`}>
                              {t('삭제')}
                            </CustomText>
                          </TouchableOpacity>
                        )}
                      </>
                    )}
                  </SafeAreaView>
                </TouchableWithoutFeedback>
              </KeyboardAvoidingView>
            </TouchableWithoutFeedback>
          </Modal>
          <Modal
            animationType="fade" // 애니메이션 없이 즉시 사라지도록 설정
            transparent={true}
            visible={keepHandler.isModalVisible}
            onRequestClose={() => keepHandler.setIsModalVisible(false)}>
            {/* 모달 바깥을 클릭하면 닫히도록 설정 */}
            <TouchableWithoutFeedback
              onPress={() => keepHandler.setIsModalVisible(false)}>
              <View style={tw`flex-1 bg-[rgba(0,0,0,0.5)] justify-end`}>
                {/* 모달 안쪽 영역만 따로 터치 가능하도록 분리 */}
                <TouchableWithoutFeedback>
                  <SafeAreaView
                    edges={['bottom']}
                    style={tw`bg-[${designatedColor.BG}] p-6 rounded-t-xl`}>
                    {/* 상단 헤더 */}
                    <View style={tw`flex-row justify-between items-center`}>
                      <CustomText
                        style={tw`text-[${designatedColor.TEXT}] text-lg font-bold`}>
                        {t('정렬 방식')}
                      </CustomText>
                      {/* <TouchableOpacity onPress={() => setIsModalVisible(false)}>
                    <Text style={tw`text-[${designatedColor.TEXT}] text-lg`}>✕</Text>
                  </TouchableOpacity> */}
                    </View>

                    {/* 정보 */}
                    <View style={tw`mt-4`}>
                      {/* <Text style={tw`text-[pink] text-sm`}>11112 김민석</Text> */}
                      <View style={tw`mt-4`}>
                        {keepHandler.filters.map(filter => (
                          <View
                            key={filter}
                            // style={tw`flex-row justify-between mt-2 mx-2`}
                          >
                            <TouchableOpacity
                              onPress={() => {
                                keepHandler.handleOnPressChangeFilter(filter);
                              }}
                              style={tw`flex-row justify-between mt-2 mx-2 p-2`}
                              activeOpacity={0.8}>
                              <CustomText
                                style={[
                                  tw`text-sm`,
                                  filter === keepHandler.selectedFilter
                                    ? tw`text-[${designatedColor.VIOLET2}] font-bold` // userGender가 'FEMALE'이면 핑크색과 굵은 폰트
                                    : tw`text-[${designatedColor.TEXT}]`, // 그 외에는 기본 흰색
                                ]}>
                                {showFilter(filter)}
                              </CustomText>
                              {filter === keepHandler.selectedFilter ? (
                                <CheckFilled2Icon
                                  color={designatedColor.ACCENT}
                                  width={16}
                                  height={16}
                                />
                              ) : (
                                // <CheckIcon width={16} height={16} />
                                <></>
                              )}
                            </TouchableOpacity>
                          </View>
                        ))}
                      </View>
                    </View>

                    {/* 닫기 버튼 */}
                    <TouchableOpacity
                      onPress={() => keepHandler.setIsModalVisible(false)}
                      style={tw`py-4 mt-2 border-t-[0.4px] border-[${designatedColor.GRAY5}]`}>
                      <CustomText
                        style={tw`text-center text-[${designatedColor.TEXT}]`}>
                        {t('닫기')}
                      </CustomText>
                    </TouchableOpacity>
                  </SafeAreaView>
                </TouchableWithoutFeedback>
              </View>
            </TouchableWithoutFeedback>
          </Modal>
        </>
      )}
    </View>
  );
}

export default KeepScreen;
