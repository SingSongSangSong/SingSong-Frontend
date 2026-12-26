# 판매 국가 정하기

2026-12-26에 찾아본 내용이다. **법률 검토가 아니다.** 나라를 늘리는 것은 사용자가 정한다.

**2026-12-26 사용자 결정: 두 스토어 모두 모든 나라에 낸다.** 앱스토어를 한국 1곳에서 175곳으로 넓혔다(반영까지 최대 24시간). Play는 이미 177곳이었다.
아래 추천과 다른 결정이라, 표의 "이유"는 문제가 생겼을 때 볼 위험 목록으로 남긴다. 나라를 빼려면 App Store Connect → Pricing and Availability → Manage Availability에서 끈다.

## 왜 필요한가
아이폰 앱은 2026-12-26까지 한국 앱스토어에만 있었다. 여행자는 보통 자기 나라 계정을 써서 한국에 와도 앱을 못 받았다.
영어 웹 화면(`/api/sing`)은 스토어와 상관없이 지금도 어느 나라에서나 열린다.

## 추천

| 나라 | 추천 | 이유 |
|---|---|---|
| 태국 | 먼저 연다 | 앱에 태국어가 있다. 태국 법은 해외 앱에도 적용되고 현지 대리인을 두라고 하지만, 민감한 정보를 다루지 않고 정보량이 많지 않으면 예외다(37·38조). "많다"의 기준은 확인하지 못했다. |
| 싱가포르·필리핀·말레이시아 | 태국과 같이 | 영어로 쓸 수 있다. 개인정보 담당자를 정해야 할 수 있다. 말레이시아는 정보를 나라 밖으로 옮길 때 조건이 있다. |
| 베트남 | 확인 뒤에 | 2026-01-01부터 새 개인정보법이 시행됐고 해외 앱도 대상일 수 있다. 작은 회사는 일부 의무가 5년 미뤄지지만, 정보를 나라 밖으로 옮길 때 내는 서류까지 빠지는지는 자료마다 다르다. 벌금이 크다. |
| 인도네시아 | 아직 열지 않는다 | 해외 앱도 먼저 정부에 등록(PSE)해야 하고 현지 연락 담당자가 필요하다고 한다. 등록하지 않으면 접속이 막힐 수 있다. |
| 미국 | 아직 열지 않는다 | 텍사스에서 2026-06부터 앱이 스토어의 나이 정보를 받아 처리해야 한다. 지금 앱에는 이 기능이 없다. 유타와 루이지애나는 2027년부터다. |
| 대만·홍콩·마카오 | 확인 뒤에 | 앱에 번체가 있다(#123). 개인정보법은 아직 확인하지 못했다. |
| 중국 본토 | 아직 열지 않는다 | 앱스토어에 내려면 중국 정부에 등록한 번호(ICP)가 필요할 수 있다. 간체는 다른 나라 계정을 쓰는 사람에게 쓸모가 있다. |
| 일본 | 확인 뒤에 | 다음 앱 버전부터 일본어가 있다. 현지 대리인이 필요하다는 자료가 있다. |
| 유럽연합 | 열지 않는다 | 판매자 신고를 해야 한다. 판매자로 신고하면 주소·전화·이메일이 스토어에 공개된다. 광고 동의 창도 따로 필요하다. |

베트남·인도네시아를 열지 않아도 번역은 쓸모가 있다. 한국 계정을 쓰는 유학생과 거주자는 지금도 앱을 받을 수 있다.

## Play에서 먼저 볼 것
태국·베트남·인도네시아·필리핀에서 Play 상품 페이지가 이미 열린다. 안드로이드는 이미 이 나라들에 나가 있을 수 있다.
Play Console → 프로덕션 → 국가/지역에서 확인하고, 위 표에 맞게 뺄 나라를 정한다.

## 순서
1. (끝) 시행일은 2027년 1월 26일, 가입은 만 14세부터.
2. (끝, 2026-12-26) 노션에 새 약관과 처리방침을 올렸다. 이전 글은 같은 페이지 맨 아래에 있다. 시행일이 지나면 위쪽 안내 문구를 지운다.
   - 영어 약관: https://piquant-leek-b2c.notion.site/442743b14fbd809097d7c00db5ee7f19
   - 영어 처리방침: https://piquant-leek-b2c.notion.site/442743b14fbd804caaade2638c534811
3. (끝, 2026-12-26) 앱에서 한국어가 아니면 영어판 주소를 연다(#122, 다음 앱 버전부터).
4. 번역된 앱이 들어간 버전을 낼 때 스토어 글을 같이 넣는다.
5. 승인되면 판매 국가를 늘리고, 그 뒤 웹 화면에 앱 받기 단추를 넣는다.

## 출처
- 태국: [개인정보보호법 영어 번역](https://clinregs.niaid.nih.gov/sites/default/files/documents/thailand/PDPA_GoogleTranslation.pdf) 5·37·38조
- 베트남: [Tilleke & Gibbins](https://www.tilleke.com/insights/vietnams-new-personal-data-protection-law-a-closer-look/82/), [CMS](https://cms.law/en/int/legal-updates/demystifying-vietnam-s-new-laws-regulating-data-and-navigating-key-compliance-for-businesses)
- 인도네시아: [MAM Solutions](https://mamsolutions.net/insights/pse-registration-in-indonesia/) (등록 대행사 글)
- 싱가포르·필리핀·말레이시아: [Bird & Bird, 2024](https://www.law.berkeley.edu/wp-content/uploads/2024/03/Bird-Bird-and-Google-APAC-Privacy-Law-Year-in-Review-excluding-US-EU-and-UK-15-March-2024-1.pdf), [American Bar Association](https://www.americanbar.org/groups/international_law/resources/international-law-news/2022-winter/data-privacy-asean-region) (검색 결과 요약만 봄)
- 일본: [law.asia](https://law.asia/japan-data-privacy-laws/) (검색 결과 요약만 봄)
- 미국 주별 나이 확인: [FPF 비교표](https://fpf.org/wp-content/uploads/2026/06/FPF-Legislation-TX-UT-LA-App-Store-Accountability-Act-Comparison-Chart.pdf) (검색 결과 요약만 봄)
- 유럽연합: [Apple 도움말](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/)
- 중국 본토 ICP: [Apple 도움말](https://developer.apple.com/help/app-store-connect/reference/app-information/app-information/)
- 스토어 언어: [Apple 도움말](https://developer.apple.com/help/app-store-connect/reference/app-information/app-store-localizations/)
