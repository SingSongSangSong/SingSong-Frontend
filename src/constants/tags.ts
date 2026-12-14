const tags = [
  '저음노래',
  '고음노래',
  '헤어졌을때',
  '썸',
  '댄스중독',
  '신남과잔잔사이',
  '쉬어가는노래',
] as const;

// keys mirror the server's airec.TagLabel
const TASTE_TAGS: {key: string; label: string}[] = [
  {key: 'breakup', label: '이별'},
  {key: 'ballads', label: '발라드'},
  {key: 'ssum', label: '썸'},
  {key: 'carol', label: '캐롤'},
  {key: 'duet', label: '듀엣'},
  {key: 'rainy', label: '비 오는 날'},
  {key: 'wedding', label: '축가'},
  {key: 'military', label: '군대'},
  {key: 'office', label: '회식'},
  {key: 'finale', label: '마무리'},
  {key: 'classics', label: '명곡'},
  {key: 'dance', label: '신나는'},
  {key: 'high', label: '고음'},
  {key: 'low', label: '저음'},
  {key: 'rnb', label: '알앤비'},
  {key: 'pop', label: '팝'},
  {key: 'hiphop', label: '힙합'},
  {key: 'jpop', label: 'J-POP'},
  {key: 'musical', label: '뮤지컬'},
  {key: 'band', label: '밴드'},
];

export {tags, TASTE_TAGS};
