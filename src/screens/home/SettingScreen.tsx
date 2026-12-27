import React, {useEffect, useState} from 'react';
import {StackScreenProps} from '@react-navigation/stack';
import tw from 'twrnc';
import {HomeStackParamList} from '../../types';
import {
  appStackNavigations,
  designatedColor,
  homeStackNavigations,
} from '../../constants';
import {
  Image,
  Linking,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';
import {CustomModal} from '../../components';
import {CommonActions} from '@react-navigation/native';
import VersionStore from '../../store/VersionStore';
import useSetting from '../../hooks/useSetting';
import AppleIcon from '../../assets/svg/appleWhiteLogo.svg';
import GoogleLogo from '../../assets/svg/googleLogo.svg';
import CustomText from '../../components/text/CustomText';
import ArrowRightIcon from '../../assets/svg/arrowRight.svg';
import GuestStore from '../../store/GuestStore';
import useGuestLogin from '../../hooks/useGuestLogin';
import {logTrack, policyUrl} from '../../utils';
import {useThemeStore} from '../../store/useThemeStore';
import Toast from 'react-native-toast-message';
import usePreference from '../../hooks/usePreference';
import {PreferenceSheet} from '../../components/message/PreferenceSheet';
import {preferenceSummary} from '../../utils/preferenceSummary';
import KonoSongSettingRow from '../../components/module/KonoSongSettingRow';
import ReminderSettingRow from '../../components/module/ReminderSettingRow';
import {LanguageSheet} from '../../components/message/LanguageSheet';
import {LANGS, t} from '../../i18n';
import {useLangStore} from '../../store/useLangStore';

type SettingScreenProps = StackScreenProps<
  HomeStackParamList,
  typeof homeStackNavigations.SETTING
>;

function SettingScreen(props: SettingScreenProps) {
  const settingHandler = useSetting();
  const [isWithdraw, setIsWithdraw] = useState(false);
  const currentVersion = VersionStore(state => state.currentVersion);
  // const isGuest = GuestStore(state => state.isGuest);
  const {getGuestState} = GuestStore();
  // const isGuest = getGuestState();
  const [isGuest, setIsGuest] = useState();
  const {preference, save} = usePreference();
  const [prefOpen, setPrefOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const lang = useLangStore(state => state.lang);
  const mode = useThemeStore(state => state.mode);
  const setMode = useThemeStore(state => state.setMode);

  useEffect(() => {
    initIsGuest();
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

  const {goLogin: handleOnPressLoginButton} = useGuestLogin();

  return (
    <SafeAreaView style={tw`flex-1 bg-[${designatedColor.BACKGROUND_BLACK}]`}>
      <ScrollView>
        <View style={tw`mx-4 py-4`}>
          <CustomText style={tw`text-[${designatedColor.DARK_GRAY}]`}>
            {t('내 계정')}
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
                  {t('로그인')}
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
                ) : settingHandler.provider == 'GOOGLE_KEY' ? (
                  <GoogleLogo width={16} height={16} />
                ) : (
                  // <Icon name="apple" size={30} color="#000" />
                  <AppleIcon width={32} height={32} />
                )}

                <CustomText style={tw`text-[${designatedColor.TEXT}] ml-2`}>
                  {settingHandler.provider == 'KAKAO_KEY' ||
                  settingHandler.provider == 'GOOGLE_KEY'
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
                  {t('로그아웃')}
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
                {t('닉네임')}
              </CustomText>
              <View style={tw`flex-row items-center`}>
                <CustomText style={tw`text-[${designatedColor.GRAY3}] mr-2`}>
                  {settingHandler.memberInfo?.nickname &&
                  settingHandler.memberInfo?.nickname !== 'Anonymous'
                    ? settingHandler.memberInfo.nickname
                    : t('닉네임을 설정해주세요')}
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
            {t('개인 / 보안')}
          </CustomText>
          <View style={tw`mt-2`}>
            <View style={tw`items-start`}>
              <ReminderSettingRow isGuest={isGuest} />
              <KonoSongSettingRow isGuest={isGuest} />
              {preference && (
                <TouchableOpacity
                  style={tw`w-full py-3 px-2`}
                  activeOpacity={0.8}
                  onPress={() => setPrefOpen(true)}>
                  <View
                    style={tw`w-full justify-between flex-row items-center`}>
                    <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
                      {t('노래 취향')}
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
                    {t('댓글 차단 관리')}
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
                    {t('회원 탈퇴')}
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
            {t('기타')}
          </CustomText>
          <View style={tw`mt-2`}>
            <View style={tw`items-start`}>
              <TouchableOpacity
                style={tw`w-full flex-row justify-between items-center py-3 px-2`}
                activeOpacity={0.8}
                onPress={() => setLangOpen(true)}>
                {/* 못 읽는 언어로 바꿨어도 찾을 수 있게 늘 두 언어로 적는다 */}
                <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
                  언어 / Language
                </CustomText>
                <View style={tw`flex-row items-center`}>
                  <CustomText style={tw`text-[${designatedColor.GRAY3}] mr-2`}>
                    {LANGS.find(l => l.code === lang)?.label}
                  </CustomText>
                  <ArrowRightIcon
                    color={designatedColor.TEXT}
                    width={20}
                    height={20}
                  />
                </View>
              </TouchableOpacity>
              <View
                style={tw`w-full flex-row justify-between items-center py-3 px-2`}>
                <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
                  {t('화면 모드')}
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
                        {m === 'dark' ? t('다크') : t('라이트')}
                      </CustomText>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <TouchableOpacity
                testID="release-notes"
                style={tw`w-full flex-row justify-between items-center py-3 px-2`}
                activeOpacity={0.8}
                onPress={() =>
                  props.navigation.push(homeStackNavigations.RELEASE_NOTES)
                }>
                <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
                  {t('앱 버전 정보')}
                </CustomText>
                <View style={tw`flex-row items-center`}>
                  <CustomText
                    style={tw`text-[${designatedColor.TEXT_MUTED}] mr-2`}>
                    {currentVersion}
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
                onPress={() => {
                  Linking.openURL(policyUrl('privacy'));
                }}>
                <View style={tw`w-full justify-between flex-row`}>
                  <CustomText style={tw`text-[${designatedColor.TEXT}]`}>
                    {t('서비스 정책')}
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
            message={t('정말 탈퇴할까요?\n탈퇴하면 계정을 되돌릴 수 없어요.')}
            onConfirm={handleWithdrawButton}
            onCancel={() => setIsWithdraw(false)}
            confirmText={t('탈퇴하기')}
            cancelText={t('취소')}
          />
        </View>
      </ScrollView>
      <LanguageSheet visible={langOpen} onClose={() => setLangOpen(false)} />
      {prefOpen && (
        <PreferenceSheet
          visible
          initial={preference}
          initialTags={preference?.tags}
          showTags
          saveLabel={t('저장')}
          onSave={async p => {
            const ok = await save(p);
            setPrefOpen(false);
            if (!ok) {
              Toast.show({
                type: 'selectedToast',
                text1: t('저장하지 못했어요. 잠시 후 다시 시도해 주세요.'),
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
