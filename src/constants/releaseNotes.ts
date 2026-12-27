import type {Lang} from '../i18n';

// 설정 > 앱 버전 정보에서 보인다. 버전을 올릴 때 스토어 출시 글을 맨 위에 넣는다.
export const RELEASE_NOTES: {
  version: string;
  notes: Record<Lang, string[]>;
}[] = [
  {
    version: '1.8.5',
    notes: {
      ko: [
        '부른 노래: 오늘 부른 곡을 날짜별로 적고, 곡마다 내 키도 남겨 두세요',
        '코노 방: 우리 방에서 부른 기록을 카드 한 장으로 공유해요',
        '비슷한 노래가 더 다양하게, 끝까지 이어져요',
        '앱이 더 빨리 열려요',
        '영어, 중국어, 일본어, 베트남어, 태국어, 인도네시아어로도 쓸 수 있어요',
        '보관함 추천 곡이 좁게 보이던 문제와 작은 화면에서 잘리던 화면을 고쳤어요',
      ],
      en: [
        'SingSong now speaks English, Chinese, Japanese, Vietnamese, Thai and Indonesian. Search Korean songs by their English title or by how they sound, and find the karaoke number.',
      ],
      vi: [
        'SingSong nay có tiếng Anh, tiếng Trung, tiếng Nhật, tiếng Việt, tiếng Thái và tiếng Indonesia. Tìm bài hát Hàn Quốc bằng tên tiếng Anh hoặc theo cách đọc, rồi lấy mã karaoke.',
      ],
      th: [
        'SingSong ใช้ได้แล้วในภาษาอังกฤษ จีน ญี่ปุ่น เวียดนาม ไทย และอินโดนีเซีย ค้นหาเพลงเกาหลีด้วยชื่อภาษาอังกฤษหรือตามเสียงอ่าน แล้วดูหมายเลขคาราโอเกะได้เลย',
      ],
      id: [
        'SingSong kini tersedia dalam bahasa Inggris, Mandarin, Jepang, Vietnam, Thai, dan Indonesia. Cari lagu Korea lewat judul Inggris atau cara bacanya, lalu dapatkan nomor karaokenya.',
      ],
      zh: [
        'SingSong 现在支持英文、中文、日文、越南文、泰文和印尼文。用英文歌名或发音搜索韩国歌曲，就能找到 KTV 歌曲编号。',
      ],
      'zh-TW': [
        'SingSong 現在支援英文、中文、日文、越南文、泰文和印尼文。用英文歌名或發音搜尋韓國歌曲，就能找到 KTV 歌曲編號。',
      ],
      ja: [
        'SingSongが英語、中国語、日本語、ベトナム語、タイ語、インドネシア語に対応しました。K-POPは英語の曲名や読み方、J-POPは日本語の曲名で検索して、カラオケの曲番号を見つけられます。',
      ],
    },
  },
];
