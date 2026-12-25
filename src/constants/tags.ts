import {msg} from '../i18n';

// keys mirror the server's airec.TagLabel
const TASTE_TAGS: {key: string; label: string}[] = [
  {key: 'breakup', label: msg('이별')},
  {key: 'ballads', label: msg('발라드')},
  {key: 'ssum', label: msg('썸')},
  {key: 'carol', label: msg('캐롤')},
  {key: 'duet', label: msg('듀엣')},
  {key: 'rainy', label: msg('비 오는 날')},
  {key: 'wedding', label: msg('축가')},
  {key: 'military', label: msg('군대')},
  {key: 'office', label: msg('회식')},
  {key: 'finale', label: msg('마무리')},
  {key: 'classics', label: msg('명곡')},
  {key: 'dance', label: msg('신나는')},
  {key: 'high', label: msg('고음')},
  {key: 'low', label: msg('저음')},
  {key: 'rnb', label: msg('알앤비')},
  {key: 'pop', label: msg('팝')},
  {key: 'hiphop', label: msg('힙합')},
  {key: 'jpop', label: 'J-POP'},
  {key: 'musical', label: msg('뮤지컬')},
  {key: 'band', label: msg('밴드')},
];

export {TASTE_TAGS};
