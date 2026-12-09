import { describe, it, expect } from "vitest";
import {
  analyze, parseCsvLine, parseTable, parseDate, addMonths, dayDiff, parseMoney, formatMoney,
  purposeKind, changeKind, proofKind, ownKind, refundPending, interestPending, auditKind,
  gradeOf, toCsv, AXES, SETTLE_MONTHS, AUDIT_THRESHOLD, VERSION,
} from "../assets/grantcheck.js";
import { SAMPLE_BAD_KO, SAMPLE_CLEAN_KO, SAMPLE_BAD_EN, SAMPLE_CLEAN_EN } from "../data/samples.js";

const TODAY = "2026-12-09T12:00:00Z";
const run = (t) => analyze(t, { today: TODAY });

describe("CSV 읽기", () => {
  it("쉼표와 따옴표를 읽는다", () => {
    expect(parseCsvLine('"안전교육, 상반기",한빛안전교육원,12000000', ",")).toEqual([
      "안전교육, 상반기", "한빛안전교육원", "12000000",
    ]);
  });
  it("탭을 구분자로 알아본다", () => {
    const t = parseTable("보조사업명\t사업번호\n안전교육\tG-01");
    expect(t.delim).toBe("\t");
    expect(t.rows[0].id).toBe("G-01");
  });
  it("머리글이 없으면 header 오류", () => {
    expect(parseTable("가,나,다\n1,2,3").error).toBe("header");
  });
  it("빈 입력은 empty 오류", () => {
    expect(parseTable("  ").error).toBe("empty");
  });
  it("열 이름이 조금 달라도 찾는다", () => {
    const t = parseTable("사업명,기관,금액,교부일자\n안전교육,한빛안전교육원,12000000,2026-01-10");
    expect(t.rows[0].name).toBe("안전교육");
    expect(t.rows[0].org).toBe("한빛안전교육원");
    expect(t.rows[0].amountRaw).toBe("12000000");
    expect(t.rows[0].grantedRaw).toBe("2026-01-10");
  });
  it("사업번호가 비어도 행은 읽는다", () => {
    const t = parseTable("사업명,기관\n안전교육,한빛안전교육원");
    expect(t.rows).toHaveLength(1);
    expect(t.rows[0].id).toBe("");
  });
});

describe("금액", () => {
  it("쉼표와 원을 읽는다", () => {
    expect(parseMoney("12,000,000원")).toBe(12000000);
  });
  it("억과 만을 읽는다", () => {
    expect(parseMoney("1억 2천만원")).toBe(120000000);
    expect(parseMoney("4천만원")).toBe(40000000);
  });
  it("없으면 null", () => {
    expect(parseMoney("")).toBeNull();
    expect(parseMoney("해당없음")).toBeNull();
  });
  it("사람이 읽는 금액으로 되돌린다", () => {
    expect(formatMoney(120000000, "ko")).toBe("1.2억원");
    expect(formatMoney(489000000, "ko")).toBe("4.9억원");
  });
});

describe("날짜", () => {
  it("네 가지 표기를 읽는다", () => {
    expect(parseDate("2026-11-30").toISOString().slice(0, 10)).toBe("2026-11-30");
    expect(parseDate("2026.11.30").toISOString().slice(0, 10)).toBe("2026-11-30");
    expect(parseDate("2026년 11월 30일").toISOString().slice(0, 10)).toBe("2026-11-30");
    expect(parseDate("2026/11/30").toISOString().slice(0, 10)).toBe("2026-11-30");
  });
  it("없음은 null", () => {
    expect(parseDate("")).toBeNull();
    expect(parseDate("해당없음")).toBeNull();
  });
  it("두 달을 더하면 말일을 지킨다", () => {
    expect(addMonths(parseDate("2026-11-30"), 2).toISOString().slice(0, 10)).toBe("2027-01-30");
    expect(addMonths(parseDate("2026-12-31"), 2).toISOString().slice(0, 10)).toBe("2027-02-28");
  });
  it("날짜 차이는 b − a", () => {
    expect(dayDiff(parseDate("2026-11-30"), parseDate("2026-12-09"))).toBe(9);
  });
});

describe("용도·변경", () => {
  it("적합·목적 외·모름을 가른다", () => {
    expect(purposeKind("적합")).toBe("ok");
    expect(purposeKind("목적 내")).toBe("ok");
    expect(purposeKind("목적외")).toBe("off");
    expect(purposeKind("다른 용도")).toBe("off");
    expect(purposeKind("")).toBe("missing");
    expect(purposeKind("검토")).toBe("unclear");
  });
  it("변경 승인 여부를 가른다", () => {
    expect(changeKind("없음")).toBe("none");
    expect(changeKind("해당없음")).toBe("none");
    expect(changeKind("승인")).toBe("approved");
    expect(changeKind("변경 미승인")).toBe("unapproved");
    expect(changeKind("변경")).toBe("unclear");
  });
});

describe("증빙·자부담", () => {
  it("증빙 완비·일부·없음", () => {
    expect(proofKind("전건")).toBe("ok");
    expect(proofKind("12/14")).toBe("partial");
    expect(proofKind("14/14")).toBe("ok");
    expect(proofKind("일부")).toBe("partial");
    expect(proofKind("없음")).toBe("missing");
    expect(proofKind("")).toBe("missing");
  });
  it("자부담 이행·일부·미이행", () => {
    expect(ownKind("이행")).toBe("ok");
    expect(ownKind("100%")).toBe("ok");
    expect(ownKind("일부")).toBe("partial");
    expect(ownKind("50%")).toBe("partial");
    expect(ownKind("미이행")).toBe("missing");
    expect(ownKind("해당없음")).toBe("none");
  });
});

describe("이자·잔액·검증", () => {
  it("미처리 이자를 잡는다", () => {
    expect(interestPending("미처리 320000")).toBe(true);
    expect(interestPending("없음")).toBe(false);
    expect(interestPending("반납")).toBe(false);
  });
  it("잔액 반납 여부를 가른다", () => {
    expect(refundPending("미반납 1200000")).toBe(true);
    expect(refundPending("500000")).toBe(true);
    expect(refundPending("반납")).toBe(false);
    expect(refundPending("0원")).toBe(false);
    expect(refundPending("없음")).toBe(false);
  });
  it("1억 이상만 검증 대상", () => {
    expect(auditKind("해당없음", 99000000)).toBe("not-needed");
    expect(auditKind("해당없음", 100000000)).toBe("missing");
    expect(auditKind("완료", 120000000)).toBe("ok");
    expect(auditKind("미실시", 120000000)).toBe("missing");
  });
});

describe("판정", () => {
  it("표본 손볼 대장은 73.1 C", () => {
    const r = run(SAMPLE_BAD_KO);
    expect(r.ok).toBe(true);
    expect(r.score).toBeCloseTo(73.1, 1);
    expect(r.grade).toBe("C");
    expect(r.band).toBe("poor");
  });
  it("지적 19가지를 센다", () => {
    const r = run(SAMPLE_BAD_KO);
    expect(r.findings).toHaveLength(19);
    expect(r.stats.highCount).toBe(13);
    expect(r.stats.medCount).toBe(6);
    expect(r.stats.lowCount).toBe(0);
  });
  it("여덟 축과 배점 합이 100", () => {
    expect(AXES).toHaveLength(8);
    expect(AXES.reduce((s, a) => s + a.max, 0)).toBe(100);
  });
  it("용도 외 사용과 초과 집행을 짚는다", () => {
    const r = run(SAMPLE_BAD_KO);
    expect(r.findings.find((f) => f.code === "purpose_off").rows).toEqual([4, 11]);
    expect(r.findings.find((f) => f.code === "overrun").data.over).toBe(4000000);
    expect(r.findings.find((f) => f.code === "late_spend").rows).toEqual([2, 7, 11]);
  });
  it("1억 이상 검증 누락을 짚는다", () => {
    const r = run(SAMPLE_BAD_KO);
    expect(r.findings.find((f) => f.code === "audit_missing").rows).toEqual([3, 12]);
    expect(r.stats.needsAudit).toBe(2);
  });
  it("정산 기한 2개월을 넘긴 행을 짚는다", () => {
    const r = run(SAMPLE_BAD_KO);
    const f = r.findings.find((x) => x.code === "settle_late");
    expect(f.rows).toEqual([2, 7]);
    expect(f.data.days).toBeGreaterThan(0);
  });
  it("갖춘 대장은 100.0 A+", () => {
    const r = run(SAMPLE_CLEAN_KO);
    expect(r.score).toBe(100);
    expect(r.grade).toBe("A+");
    expect(r.band).toBe("ready");
    expect(r.findings).toHaveLength(0);
  });
  it("영문 대장도 같은 점수", () => {
    expect(run(SAMPLE_BAD_EN).score).toBeCloseTo(73.1, 1);
    expect(run(SAMPLE_CLEAN_EN).score).toBe(100);
  });
  it("행 점수는 0~100", () => {
    for (const row of run(SAMPLE_BAD_KO).rowScore) {
      expect(row.score).toBeGreaterThanOrEqual(0);
      expect(row.score).toBeLessThanOrEqual(100);
    }
  });
  it("가장 낮은 행은 시설 보수 45.0", () => {
    const r = run(SAMPLE_BAD_KO);
    expect(r.stats.worst.title).toBe("시설 보수");
    expect(r.stats.worst.score).toBeCloseTo(45, 1);
  });
  it("등급 경계", () => {
    expect(gradeOf(100)).toBe("A+");
    expect(gradeOf(95)).toBe("A+");
    expect(gradeOf(85)).toBe("A");
    expect(gradeOf(75)).toBe("B");
    expect(gradeOf(60)).toBe("C");
    expect(gradeOf(59.9)).toBe("D");
  });
  it("상수", () => {
    expect(SETTLE_MONTHS).toBe(2);
    expect(AUDIT_THRESHOLD).toBe(100000000);
    expect(VERSION).toBe("1.0.0");
  });
  it("CSV 내보내기에 행 점수가 들어간다", () => {
    const csv = toCsv(run(SAMPLE_BAD_KO), "ko");
    expect(csv.split("\n")[0]).toContain("보조사업명");
    expect(csv.trim().split("\n")).toHaveLength(13);
    expect(csv).toContain("45.0");
  });
  it("빈 대장은 오류로 돌려준다", () => {
    expect(run("").ok).toBe(false);
    expect(run("가,나\n1,2").error).toBe("header");
  });
});
