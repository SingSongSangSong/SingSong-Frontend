import React, {useEffect, useState} from 'react';
import {StackScreenProps} from '@react-navigation/stack';
import tw from 'twrnc';
import {HomeStackParamList} from '../../types';
import {
  ACCESS_TOKEN,
  appStackNavigations,
  designatedColor,
  homeStackNavigations,
  REFRESH_TOKEN,
} from '../../constants';
import {
  Image,
  Linking,
  SafeAreaView,
  TouchableOpacity,
  View,
} from 'react-native';
import {CustomModal} from '../../components';
import {CommonActions} from '@react-navigation/native';
import VersionStore from '../../store/VersionStore';
import useSetting from '../../hooks/useSetting';
import AppleIcon from '../../assets/svg/appleWhiteLogo.svg';
import CustomText from '../../components/text/CustomText';
import ArrowRightIcon from '../../assets/svg/arrowRight.svg';
import GuestStore from '../../store/GuestStore';
import TokenStore from '../../store/TokenStore';
import {logPageView, logTrack} from '../../utils';
import {useThemeStore} from '../../store/useThemeStore';
import Toast from 'react-native-toast-message';
import usePreference from '../../hooks/usePreference';
import {PreferenceSheet} from '../../components/message/PreferenceSheet';
import {preferenceSummary} from '../../utils/preferenceSummary';

type SettingScreenProps = StackScreenProps<
  HomeStackParamList,
  typeof homeStackNavigations.SETTING
>;

function SettingScreen(props: SettingScreenProps) {
  const settingHandler = useSetting();
  const [isWithdraw, setIsWithdraw] = useState(false);
  const currentVersion = VersionStore(state => state.currentVersion);
  // const isGuest = GuestStore(state => state.isGuest);
  const {setGuestState, getGuestState} = GuestStore();
  // const isGuest = getGuestState();
  const {removeSecureValue} = TokenStore();
  const [isGuest, setIsGuest] = useState();
  const {preference, save} = usePreference();
  const [prefOpen, setPrefOpen] = useState(false);
  const mode = useThemeStore(state => state.mode);
  const setMode = useThemeStore(state => state.setMode);

  useEffect(() => {
    initIsGuest();
    logPageView(props.route.name);
  }, []);

  const initIsGuest = async () => {
    const tempIsGuest = await getGuestState();
    setIsGuest(tempIsGuest);
  };

  const handleLogoutButton = async () => {
    await settingHandler.handleKakaoLogout();
    logTrack('logout');
    props.navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{name: appStackNavigations.LOGIN}],
      }),
    );
  };

  const handleWithdrawButton = async () => {
    if (!(await settingHandler.handleWithdraw())) {
      return;
    }
    logTrack('withdraw');
    props.navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{name: appStackNavigations.LOGIN}],
      }),
    );
  };

  const handleOnBlacklistButton = () => {
    props.navigation.push(homeStackNavigations.BLACKLIST);
  };

  const handleOnPressNicknameChange = () => {
    props.navigation.push(homeStackNavigations.NICKNAME_CHANGE, {
      nickname: settingHandler.memberInfo?.nickname || '',
    });
  };

  const handleOnPressLoginButton = async () => {
    removeSecureValue(ACCESS_TOKEN);
    removeSecureValue(REFRESH_TOKEN);
    settingHandler.clearMemberInfo();
    settingHandler.clearProvider();
    settingHandler.resetKeepList();
    // settingHandler.setIsInitalized(true);
    await setGuestState(false);
    props.navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{name: appStackNavigations.LOGIN}],
      }),
    );
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`}>
      <View style={tw`flex-1`}>
        <View style={tw`mx-4 py-4`}>
          <CustomText style={tw`text-[${designatedColor.DARK_GRAY}]`}>
            내 계정
          </CustomText>
          {isGuest ? (
            <TouchableOpacity
              onPress={handleOnPressLoginButton}
              style={tw`flex-row justify-between items-center mt-2 py-3 px-2`}>
              <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
                Guest
              </CustomText>
              <View style={tw`flex-row items-center`}>
                <CustomText style={tw`text-[${designatedColor.GRAY3}] mr-2`}>
                  로그인
                </CustomText>
                <ArrowRightIcon
                  color={designatedColor.TEXT}
                  width={20}
                  height={20}
                />
              </View>
            </TouchableOpacity>
          ) : (
            <View
              style={tw`flex-row justify-between items-center mt-2 py-3 px-2`}>
              <View style={tw`flex-row items-center`}>
                {settingHandler.provider == 'KAKAO_KEY' ? (
                  <Image
                    source={require('../../assets/png/kakaotalk.png')}
                    style={tw`w-4 h-4`}
                  />
                ) : (
                  // <Icon name="apple" size={30} color="#000" />
                  <AppleIcon width={32} height={32} />
                )}

                <CustomText style={tw`text-[${designatedColor.TEXT}] ml-2`}>
                  {settingHandler.provider == 'KAKAO_KEY'
                    ? settingHandler.memberInfo?.email
                    : 'Apple'}
                </CustomText>
              </View>
              <TouchableOpacity
                onPress={handleLogoutButton}
                style={tw`py-2 px-3 rounded-[10px] bg-[${designatedColor.SURFACE}]`}
                activeOpacity={0.8}>
                <CustomText
                  style={tw`text-[${designatedColor.GRAY3}] text-[3]`}>
                  로그아웃
                </CustomText>
              </TouchableOpacity>
            </View>
          )}
          <TouchableOpacity
            style={tw`py-3 px-2`}
            activeOpacity={0.8}
            onPress={handleOnPressNicknameChange}>
            <View style={tw`w-full justify-between flex-row items-center`}>
              <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
                닉네임
              </CustomText>
              <View style={tw`flex-row items-center`}>
                <CustomText style={tw`text-[${designatedColor.GRAY3}] mr-2`}>
                  {settingHandler.memberInfo?.nickname &&
                  settingHandler.memberInfo?.nickname !== 'Anonymous'
                    ? settingHandler.memberInfo.nickname
                    : '닉네임을 설정해주세요'}
                </CustomText>
                <ArrowRightIcon
                  color={designatedColor.TEXT}
                  width={20}
                  height={20}
                />
              </View>
            </View>
          </TouchableOpacity>
        </View>
        <View
          style={tw`mx-4 py-4 border-t-[0.5px] border-[${designatedColor.LINE}]`}>
          <CustomText style={tw`text-[${designatedColor.DARK_GRAY}]`}>
            개인 / 보안
          </CustomText>
          <View style={tw`mt-2`}>
            <View style={tw`items-start`}>
              {/* <View style={tw`p-2 mb-2`}>
                <View style={tw`w-full justify-between flex-row items-center`}>
                  <CustomText style={tw`text-[${designatedColor.TEXT}]`}>알림</CustomText>
                  <ToggleButton toggleSwitch={() => {}} />
                </View>
              </View> */}
              {preference && (
                <TouchableOpacity
                  style={tw`w-full py-3 px-2`}
                  activeOpacity={0.8}
                  onPress={() => setPrefOpen(true)}>
                  <View
                    style={tw`w-full justify-between flex-row items-center`}>
                    <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
                      노래 취향
                    </CustomText>
                    <View style={tw`flex-row items-center`}>
                      <CustomText
                        style={tw`text-[${designatedColor.GRAY3}] mr-2`}>
                        {preferenceSummary(preference)}
                      </CustomText>
                      <ArrowRightIcon
                        color={designatedColor.TEXT}
                        width={20}
                        height={20}
                      />
                    </View>
                  </View>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={tw`py-3 px-2`}
                activeOpacity={0.8}
                onPress={handleOnBlacklistButton}>
                <View style={tw`w-full justify-between flex-row`}>
                  <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
                    댓글 차단 관리
                  </CustomText>
                  <ArrowRightIcon
                    color={designatedColor.TEXT}
                    width={20}
                    height={20}
                  />
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={tw`py-3 px-2`}
                activeOpacity={0.8}
                onPress={() => setIsWithdraw(true)}>
                <View style={tw`w-full justify-between flex-row`}>
                  <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
                    회원 탈퇴
                  </CustomText>
                  <ArrowRightIcon
                    color={designatedColor.TEXT}
                    width={20}
                    height={20}
                  />
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </View>
        <View
          style={tw`mx-4 py-4 border-t-[0.5px] border-[${designatedColor.LINE}]`}>
          <CustomText style={tw`text-[${designatedColor.DARK_GRAY}]`}>
            기타
          </CustomText>
          <View style={tw`mt-2`}>
            <View style={tw`items-start`}>
              <View
                style={tw`w-full flex-row justify-between items-center py-3 px-2`}>
                <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
                  화면 모드
                </CustomText>
                <View style={tw`flex-row items-center`}>
                  {(['dark', 'light'] as const).map(m => (
                    <TouchableOpacity
                      key={m}
                      activeOpacity={0.8}
                      onPress={() => setMode(m)}
                      hitSlop={{top: 12, bottom: 12, left: 12, right: 12}}
                      style={tw`ml-4`}>
                      <CustomText
                        style={tw`text-[${
                          mode === m
                            ? designatedColor.ACCENT
                            : designatedColor.TEXT_MUTED
                        }]`}>
                        {m === 'dark' ? '다크' : '라이트'}
                      </CustomText>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <View
                style={tw`w-full flex-row justify-between items-center py-3 px-2`}>
                <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
                  앱 버전 정보
                </CustomText>
                <CustomText style={tw`text-[${designatedColor.TEXT_MUTED}]`}>
                  {currentVersion}
                </CustomText>
              </View>
              <TouchableOpacity
                style={tw`py-3 px-2`}
                activeOpacity={0.8}
                onPress={() => {
                  Linking.openURL(
                    'https://piquant-leek-b2c.notion.site/3d562645e4e74abdbd8fd470541bf0a9?pvs=4',
                  );
                }}>
                <View style={tw`w-full justify-between flex-row`}>
                  <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
                    서비스 정책
                  </CustomText>
                  <ArrowRightIcon
                    color={designatedColor.TEXT}
                    width={20}
                    height={20}
                  />
                </View>
              </TouchableOpacity>
            </View>
          </View>
          <CustomModal
            visible={isWithdraw}
            onClose={() => setIsWithdraw(false)}
            message={
              '탈퇴 후에는 다시 복구할 수 없습니다. \n그래도 계속 진행하시겠습니까?'
            }
            onConfirm={handleWithdrawButton}
            onCancel={() => setIsWithdraw(false)}
            confirmText="탈퇴"
            cancelText="취소"
          />
        </View>
      </View>
      {prefOpen && (
        <PreferenceSheet
          visible
          initial={preference}
          initialTags={preference?.tags}
          showTags
          saveLabel="저장"
          onSave={async p => {
            const ok = await save(p);
            setPrefOpen(false);
            if (!ok) {
              Toast.show({
                type: 'selectedToast',
                text1: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
                position: 'bottom',
                visibilityTime: 2000,
              });
            }
          }}
          onSkip={() => setPrefOpen(false)}
          onClose={() => setPrefOpen(false)}
        />
      )}
    </SafeAreaView>
  );
}

export default SettingScreen;
