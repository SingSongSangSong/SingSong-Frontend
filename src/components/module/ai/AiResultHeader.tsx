import React, {useState} from 'react';
import {Image, TouchableOpacity, View} from 'react-native';
import tw from 'twrnc';
import CustomText from '../../text/CustomText';
import {designatedColor} from '../../../constants';
import {Song} from '../../../types';
import {aiPickMessage} from '../../../utils/aiPickMessage';
import SingsongIcon from '../../../assets/svg/singsong.svg';
import SangsongIcon from '../../../assets/svg/sangsong.svg';
import WhiteLogoIcon from '../../../assets/svg/whiteLogo.svg';
import KeepIcon from '../../../assets/svg/keepIcon.svg';
import KeepFilledIcon from '../../../assets/svg/keepFilledIcon.svg';
import {SongName} from '../../../hooks/useSongName';
import {t} from '../../../i18n';
import {tServer} from '../../../i18n/server';
import {AiFeedbackRow} from './AiFeedbackRow';

type AiResultHeaderProps = {
  query?: string;
  songs: Song[];
  message?: string;
  character: string;
  logId?: number; // 서버가 준 이 답의 번호. 없으면 평가 줄을 그리지 않는다
  onPressSong: (song: Song) => void;
  onKeepAddPress: (songId: number) => void | Promise<boolean | null | void>;
  onKeepRemovePress: (songId: number) => void | Promise<boolean | null | void>;
};

// 대화형 AI 결과 머리말: 내 말풍선 → 캐릭터 답장 → 1순위 카드 → 목록 제목
export const AiResultHeader = ({
  query,
  songs,
  message,
  character,
  logId,
  onPressSong,
  onKeepAddPress,
  onKeepRemovePress,
}: AiResultHeaderProps) => {
  const isSangsong = character === 'sangsong';
  const Character = isSangsong ? SangsongIcon : SingsongIcon;
  const top = songs[0];
  const [isKeep, setIsKeep] = useState(!!top?.isKeep);

  const toggleKeep = () => {
    if (!top) {
      return;
    }
    const prev = isKeep;
    setIsKeep(!prev);
    // 보관함 고르기 시트 결과로 맞춘다(취소면 되돌림)
    Promise.resolve(
      prev ? onKeepRemovePress(top.songId) : onKeepAddPress(top.songId),
    ).then(r => {
      if (typeof r === 'boolean') {
        setIsKeep(r);
      } else if (r === null) {
        setIsKeep(prev);
      }
    });
  };

  return (
    <View style={tw`w-full px-4 pt-2`}>
      {query ? (
        <View
          testID="my-bubble"
          style={tw`self-end max-w-[80%] px-3.5 py-2.5 mb-3 rounded-2xl rounded-br-sm bg-[${designatedColor.ACCENT}]`}>
          <CustomText
            style={tw`text-[14px] font-bold text-[${designatedColor.ON_ACCENT}]`}>
            {query}
          </CustomText>
        </View>
      ) : null}

      <View style={tw`flex-row items-start mb-4`}>
        <View
          style={tw`w-10 h-10 rounded-full items-center justify-center mr-2 bg-[${designatedColor.SURFACE}]`}>
          <Character width={30} height={30} />
        </View>
        <View
          style={tw`flex-shrink px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-[${designatedColor.SURFACE}]`}>
          {aiPickMessage(query, songs.length, message).map(line => (
            <CustomText
              key={line}
              style={tw`text-[14px] leading-5 text-[${designatedColor.TEXT}]`}>
              {line}
            </CustomText>
          ))}
        </View>
      </View>

      {top ? (
        <TouchableOpacity
          testID="top-pick"
          activeOpacity={0.8}
          onPress={() => onPressSong(top)}
          style={tw`p-3.5 rounded-2xl bg-[${designatedColor.SURFACE}]`}>
          <CustomText
            style={tw`text-[12px] font-bold mb-2 text-[${designatedColor.SECONDARY}]`}>
            {isSangsong ? t('생송이의 1순위') : t('싱송이의 1순위')}
          </CustomText>
          <View style={tw`flex-row items-center`}>
            {top.album ? (
              <Image
                source={{uri: top.album}}
                style={tw`w-[72px] h-[72px] rounded-xl`}
              />
            ) : (
              <View
                style={tw`w-[72px] h-[72px] rounded-xl items-center justify-center bg-[${designatedColor.FIXED_BLACK}]`}>
                <WhiteLogoIcon width={40} height={40} />
              </View>
            )}
            <View style={tw`flex-1 min-w-0 mx-3`}>
              <SongName song={top}>
                {({title, sub, lines}) => (
                  <>
                    <CustomText
                      numberOfLines={1}
                      style={tw`text-[16px] font-bold text-[${designatedColor.TEXT}]`}>
                      {title}
                    </CustomText>
                    <CustomText
                      numberOfLines={lines}
                      style={tw`text-[13px] mt-0.5 text-[${designatedColor.TEXT_MUTED}]`}>
                      {sub} ·{' '}
                      <CustomText style={tw`text-[${designatedColor.ACCENT}]`}>
                        {top.songNumber}
                      </CustomText>
                    </CustomText>
                  </>
                )}
              </SongName>
              {top.reasons && top.reasons.length > 0 ? (
                <View style={tw`flex-row flex-wrap mt-1.5`}>
                  {top.reasons.slice(0, 3).map(reason => (
                    <View
                      key={reason}
                      style={tw`mr-1 mb-1 px-2 py-0.5 rounded-[8px] bg-[${designatedColor.BG}]`}>
                      <CustomText
                        style={tw`text-[11px] text-[${designatedColor.ACCENT}]`}>
                        {tServer(reason)}
                      </CustomText>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
            <TouchableOpacity
              testID="top-pick-keep"
              accessibilityLabel={
                isKeep ? t('보관함에서 빼기') : t('보관함에 담기')
              }
              onPress={toggleKeep}
              hitSlop={10}>
              {isKeep ? (
                <KeepFilledIcon
                  color={designatedColor.ACCENT}
                  width={24}
                  height={24}
                />
              ) : (
                <KeepIcon width={24} height={24} />
              )}
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      ) : null}

      {top && logId ? <AiFeedbackRow logId={logId} /> : null}

      {songs.length > 1 ? (
        <CustomText
          style={tw`text-[13px] mt-5 mb-1 text-[${designatedColor.TEXT_MUTED}]`}>
          {t('이런 곡도 어때요')}
        </CustomText>
      ) : null}
    </View>
  );
};
