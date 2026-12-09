/* 표본 보조금 집행·정산 대장 — 모두 가상 기관(한빛공원관리공단)과 가상 보조사업자의 가상 사업입니다. */

const BAD_KO = `사업번호,보조사업명,보조사업자,교부일,교부금액,집행기한,집행액,최종집행일,증빙,용도,변경,이자,잔액,종료일,정산서제출일,정산검증,자부담
G-01,안전교육 운영,한빛안전교육원,2026-01-10,12000000,2026-11-30,12000000,2026-11-20,전건,적합,없음,없음,없음,2026-11-30,2026-12-15,해당없음,이행
G-02,시설 보수,한빛종합건설,2026-02-01,48000000,2026-11-15,52000000,2026-11-25,일부,적합,변경 미승인,없음,미반납 1200000,2026-11-20,2027-03-10,해당없음,미이행
G-03,청년 일자리,한빛인력개발,2026-03-02,120000000,2026-12-15,90000000,2026-10-30,전건,적합,없음,미처리 320000,없음,2026-12-15,,,이행
G-04,마을 축제,한빛문화기획,2026-04-01,25000000,2026-10-31,0,,없음,목적외,변경 미승인,없음,없음,2026-10-31,2026-12-05,해당없음,이행
G-05,장비 구입,한빛기자재,2026-05-10,33000000,2026-11-10,33000000,2026-11-05,전건,적합,없음,없음,없음,,2026-12-20,해당없음,해당없음
G-06,노인 돌봄,한빛복지재단,2026-02-15,60000000,2026-12-20,44300000,2026-12-18,일부,적합,변경 승인,없음,없음,,, ,일부
G-07,기록물 정리,한빛기록연구소,2026-06-01,18000000,2026-06-30,18000000,2026-07-12,전건,적합,없음,없음,없음,2026-06-30,2026-09-10,해당없음,이행
G-08,지역 상권,한빛상인회,2026-01-20,9000000,2025-12-31,9000000,2025-12-20,전건,적합,없음,없음,없음,2025-12-31,2026-02-10,해당없음,이행
G-09,환경 교육,한빛환경센터,2026-03-15,,2026-12-31,6500000,2026-11-30,전건,적합,없음,없음,없음,2026-12-31,2026-12-20,해당없음,이행
G-10,안전 점검,,2026-07-01,7000000,2026-11-30,7000000,2026-11-28,전건,적합,없음,없음,없음,2026-11-30,2026-12-10,해당없음,이행
G-11,소식지 발간,한빛출판,2026-08-01,15000000,2026-11-30,15000000,2026-12-03,전건,목적외,변경,없음,없음,2026-11-30,2026-12-02,해당없음,이행
G-12,취약계층 난방,한빛에너지복지,2026-05-01,142000000,2026-11-30,142000000,2026-11-29,전건,적합,없음,미처리,없음,2026-11-30,2026-12-01,미실시,이행`;

const CLEAN_KO = `사업번호,보조사업명,보조사업자,교부일,교부금액,집행기한,집행액,최종집행일,증빙,용도,변경,이자,잔액,종료일,정산서제출일,정산검증,자부담
G-01,안전교육 운영,한빛안전교육원,2026-01-10,12000000,2026-11-30,12000000,2026-11-20,전건,적합,없음,없음,없음,2026-11-30,2026-12-15,해당없음,이행
G-02,시설 보수,한빛종합건설,2026-02-01,48000000,2026-11-15,48000000,2026-11-10,전건,적합,없음,없음,없음,2026-11-15,2026-12-20,해당없음,이행
G-03,청년 일자리,한빛인력개발,2026-03-02,120000000,2026-12-15,110000000,2026-12-01,전건,적합,없음,없음,없음,2026-12-15,,완료,이행
G-04,기록물 정리,한빛기록연구소,2026-06-01,18000000,2026-06-30,18000000,2026-06-25,전건,적합,없음,없음,없음,2026-06-30,2026-08-20,해당없음,이행
G-05,환경 교육,한빛환경센터,2026-03-15,6500000,2026-12-31,6500000,2026-11-30,전건,적합,없음,없음,없음,2026-12-31,,해당없음,이행
G-06,취약계층 난방,한빛에너지복지,2026-05-01,142000000,2026-11-30,142000000,2026-11-29,전건,적합,없음,없음,없음,2026-11-30,2026-12-20,완료,이행`;

const BAD_EN = `Project,Programme,Recipient,Awarded,Amount,Spend by,Spent,Last payment,Proof,Purpose,Change,Interest,Balance,Closed,Settled,Audit,Own share
G-01,Safety training,Hanbit Safety Institute,2026-01-10,12000000,2026-11-30,12000000,2026-11-20,complete,compliant,none,none,none,2026-11-30,2026-12-15,not required,met
G-02,Building repair,Hanbit Construction,2026-02-01,48000000,2026-11-15,52000000,2026-11-25,partial,compliant,unapproved,none,unreturned 1200000,2026-11-20,2027-03-10,not required,unmet
G-03,Youth jobs,Hanbit HR,2026-03-02,120000000,2026-12-15,90000000,2026-10-30,complete,compliant,none,unhandled 320000,none,2026-12-15,,,met
G-04,Village festival,Hanbit Culture,2026-04-01,25000000,2026-10-31,0,,none,off-purpose,unapproved,none,none,2026-10-31,2026-12-05,not required,met
G-05,Equipment,Hanbit Supply,2026-05-10,33000000,2026-11-10,33000000,2026-11-05,complete,compliant,none,none,none,,2026-12-20,not required,not required
G-06,Elder care,Hanbit Welfare,2026-02-15,60000000,2026-12-20,44300000,2026-12-18,partial,compliant,approved,none,none,,, ,partial
G-07,Records arrangement,Hanbit Records,2026-06-01,18000000,2026-06-30,18000000,2026-07-12,complete,compliant,none,none,none,2026-06-30,2026-09-10,not required,met
G-08,Local shops,Hanbit Merchants,2026-01-20,9000000,2025-12-31,9000000,2025-12-20,complete,compliant,none,none,none,2025-12-31,2026-02-10,not required,met
G-09,Environment training,Hanbit Environment,2026-03-15,,2026-12-31,6500000,2026-11-30,complete,compliant,none,none,none,2026-12-31,2026-12-20,not required,met
G-10,Safety inspection,,2026-07-01,7000000,2026-11-30,7000000,2026-11-28,complete,compliant,none,none,none,2026-11-30,2026-12-10,not required,met
G-11,Newsletter,Hanbit Publishing,2026-08-01,15000000,2026-11-30,15000000,2026-12-03,complete,off-purpose,change,none,none,2026-11-30,2026-12-02,not required,met
G-12,Winter heating,Hanbit Energy,2026-05-01,142000000,2026-11-30,142000000,2026-11-29,complete,compliant,none,unhandled,none,2026-11-30,2026-12-01,not done,met`;

const CLEAN_EN = `Project,Programme,Recipient,Awarded,Amount,Spend by,Spent,Last payment,Proof,Purpose,Change,Interest,Balance,Closed,Settled,Audit,Own share
G-01,Safety training,Hanbit Safety Institute,2026-01-10,12000000,2026-11-30,12000000,2026-11-20,complete,compliant,none,none,none,2026-11-30,2026-12-15,not required,met
G-02,Building repair,Hanbit Construction,2026-02-01,48000000,2026-11-15,48000000,2026-11-10,complete,compliant,none,none,none,2026-11-15,2026-12-20,not required,met
G-03,Youth jobs,Hanbit HR,2026-03-02,120000000,2026-12-15,110000000,2026-12-01,complete,compliant,none,none,none,2026-12-15,,complete,met
G-04,Records arrangement,Hanbit Records,2026-06-01,18000000,2026-06-30,18000000,2026-06-25,complete,compliant,none,none,none,2026-06-30,2026-08-20,not required,met
G-05,Environment training,Hanbit Environment,2026-03-15,6500000,2026-12-31,6500000,2026-11-30,complete,compliant,none,none,none,2026-12-31,,not required,met
G-06,Winter heating,Hanbit Energy,2026-05-01,142000000,2026-11-30,142000000,2026-11-29,complete,compliant,none,none,none,2026-11-30,2026-12-20,complete,met`;

export const SAMPLE_BAD_KO = BAD_KO;
export const SAMPLE_CLEAN_KO = CLEAN_KO;
export const SAMPLE_BAD_EN = BAD_EN;
export const SAMPLE_CLEAN_EN = CLEAN_EN;

export function sample(kind, lang = "ko") {
  const en = lang === "en";
  if (kind === "clean") return en ? CLEAN_EN : CLEAN_KO;
  return en ? BAD_EN : BAD_KO;
}
