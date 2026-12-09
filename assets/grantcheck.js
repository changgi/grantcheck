/*!
 * grantcheck.js — 보조금 집행·정산 대장의 판정 셈.
 * 화면(app.js)은 이 파일의 analyze·toCsv·AXES 만 쓴다. 서버·외부 요청 없음.
 *
 * 기준의 출처는 「보조금 관리에 관한 법률」 제17조(교부 결정)·제19조(통지)·
 * 제21조(사정 변경에 의한 변경·취소)·제22조(용도 외 사용 금지)·제27조(실적 보고)와
 * 같은 법 시행령 제12조(실적 보고 기한 — 2개월, 지방자치단체 3개월)·
 * 제12조의2(정산보고서 검증 — 총액 1억원), 제31조(반환과 이자)다.
 * 지방자치단체의 보조금은 「지방재정법」과 지방보조금 관리기준이 우선한다.
 */

export const VERSION = "1.0.0";
export const RULE_DATE = "2026-12-09";

export const AXES = [
  { key: "grant", ko: "교부 결정", en: "Award", max: 12 },
  { key: "use", ko: "용도·변경", en: "Purpose & change", max: 16 },
  { key: "proof", ko: "증빙", en: "Evidence", max: 14 },
  { key: "execute", ko: "집행·기한", en: "Spending & deadline", max: 12 },
  { key: "own", ko: "자부담", en: "Own share", max: 10 },
  { key: "fund", ko: "이자·잔액", en: "Interest & balance", max: 12 },
  { key: "settle", ko: "정산", en: "Settlement", max: 14 },
  { key: "manage", ko: "기본·종료", en: "Identity & closing", max: 10 },
];

/* 실적보고서는 사업 완료·폐지 승인·회계연도 종료 뒤 2개월 안에 낸다(시행령 제12조). */
export const SETTLE_MONTHS = 2;
/* 보조금 총액 1억원 이상이면 정산보고서 적정성 검증을 받아야 한다(시행령 제12조의2). */
export const AUDIT_THRESHOLD = 100000000;
/* 용도 외 사용은 5년 이하 징역 또는 5천만원 이하 벌금(법 제41조). */
export const PENALTY = "5년 이하 징역 또는 5천만원 이하 벌금";

const OK_PROOF = /^(완비|전건|전부|모두|적정|ok|complete|all|full)$/i;
const PART_PROOF = /^(일부|부분|일부만|partial|some)$/i;
const NONE = /^(없음|미제출|없|무|no|none|n|-|—)$/i;
const OK_OWN = /^(이행|완료|납부|충족|ok|met|done|complete)$/i;
const PART_OWN = /^(일부|부분|미달|partial|short)$/i;
const NA = /^(해당\s*없음|해당없음|불필요|없음|n\/a|na|not applicable|not required|none needed)$/i;

const COLS = {
  id: ["사업번호", "번호", "사업id", "관리번호", "id", "project"],
  name: ["보조사업명", "사업명", "사업", "program", "programme", "project name", "grant"],
  org: ["보조사업자", "수행기관", "기관", "법인", "recipient", "grantee", "organization"],
  granted: ["교부일", "교부일자", "교부 결정일", "granted", "awarded"],
  amount: ["교부금액", "보조금", "보조금액", "금액", "amount", "grant amount"],
  deadline: ["집행기한", "사용기한", "집행기한일", "deadline", "spend by"],
  spent: ["집행액", "집행금액", "지출액", "spent", "spending"],
  lastpay: ["최종집행일", "마지막집행일", "최근집행일", "last payment", "last spend"],
  proof: ["증빙", "증빙자료", "증빙내역", "증빙건수", "proof", "evidence"],
  purpose: ["용도", "사용용도", "집행용도", "purpose", "use"],
  change: ["변경", "변경승인", "변경 여부", "change", "approval"],
  interest: ["이자", "이자처리", "interest"],
  refund: ["잔액", "잔액반납", "반납", "refund", "balance"],
  end: ["종료일", "사업종료일", "완료일", "end", "closing", "closed"],
  settled: ["정산서제출일", "정산제출", "정산일", "정산", "settled", "settlement"],
  audit: ["정산검증", "검증", "검증여부", "audit", "verification"],
  own: ["자부담", "자부담집행", "자부담비율", "own", "own share", "own contribution"],
};

const norm = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();

function splitLines(text) {
  return String(text || "").replace(/\r\n?/g, "\n").split("\n").filter((l) => l.trim() !== "");
}

function detectDelim(line) {
  const tabs = (line.match(/\t/g) || []).length;
  const commas = (line.match(/,/g) || []).length;
  return tabs > commas ? "\t" : ",";
}

export function parseCsvLine(line, delim) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((v) => v.trim());
}

function mapHeader(header) {
  const map = {};
  const used = new Set();
  for (const [field, aliases] of Object.entries(COLS)) {
    const idx = header.findIndex((h, i) => !used.has(i) && aliases.includes(norm(h).toLowerCase()));
    if (idx >= 0) { map[field] = idx; used.add(idx); }
  }
  return map;
}

export function parseTable(text) {
  const lines = splitLines(text);
  if (!lines.length) return { ok: false, error: "empty" };
  const delim = detectDelim(lines[0]);
  const header = parseCsvLine(lines[0], delim);
  const map = mapHeader(header);
  if (map.name === undefined && map.id === undefined) return { ok: false, error: "header" };
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i], delim);
    if (cells.every((c) => c === "")) continue;
    const pick = (k) => (map[k] === undefined ? "" : norm(cells[map[k]]));
    rows.push({
      i: rows.length + 1,
      line: i + 1,
      id: pick("id"),
      name: pick("name"),
      org: pick("org"),
      grantedRaw: pick("granted"),
      amountRaw: pick("amount"),
      deadlineRaw: pick("deadline"),
      spentRaw: pick("spent"),
      lastpayRaw: pick("lastpay"),
      proofRaw: pick("proof"),
      purposeRaw: pick("purpose"),
      changeRaw: pick("change"),
      interestRaw: pick("interest"),
      refundRaw: pick("refund"),
      endRaw: pick("end"),
      settledRaw: pick("settled"),
      auditRaw: pick("audit"),
      ownRaw: pick("own"),
    });
  }
  if (!rows.length) return { ok: false, error: "empty" };
  return { ok: true, header, map, rows, delim };
}

/* ── 날짜 ─────────────────────────────────────────────── */
export function parseDate(raw) {
  const s = norm(raw).replace(/\([^)]*\)/g, "").trim();
  if (!s || NA.test(s)) return null;
  let m = s.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})\.?$/);
  if (!m) m = s.match(/^(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일?$/);
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d, 12));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return dt;
}

export function dayDiff(a, b) {
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

export function addMonths(date, months) {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + months;
  const d = date.getUTCDate();
  const last = new Date(Date.UTC(y, m + 1, 0, 12));
  const day = Math.min(d, last.getUTCDate());
  return new Date(Date.UTC(y, m, day, 12));
}

/* ── 금액 ─────────────────────────────────────────────── */
export function parseMoney(raw) {
  const s = norm(raw).replace(/원|won|krw/gi, "").replace(/[\s,]/g, "");
  if (!s) return null;
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  const units = { 억: 1e8, 천만: 1e7, 백만: 1e6, 십만: 1e5, 만: 1e4, 천: 1e3 };
  let total = 0;
  let any = false;
  const re = /(\d+(?:\.\d+)?)(억|천만|백만|십만|만|천)?/g;
  let m;
  while ((m = re.exec(s))) {
    const n = Number(m[1]);
    const mult = m[2] ? units[m[2]] : 1;
    total += n * mult;
    any = true;
  }
  return any ? Math.round(total) : null;
}

export function formatMoney(n, lang = "ko") {
  if (n == null || Number.isNaN(n)) return "—";
  if (lang === "en") {
    return `KRW ${Number(n).toLocaleString("en-US")}`;
  }
  if (n >= 100000000) return `${(n / 100000000).toFixed(1).replace(/\.0$/, "")}억원`;
  if (n >= 10000) return `${Math.round(n / 10000).toLocaleString("ko-KR")}만원`;
  return `${n.toLocaleString("ko-KR")}원`;
}

/* ── 신호별 해석 ──────────────────────────────────────── */
export function purposeKind(raw) {
  const s = norm(raw).toLowerCase();
  if (!s || NA.test(s)) return "missing";
  if (/목적\s*외|용도\s*외|유용|다른\s*용도|off[\s-]?purpose|misuse/.test(s)) return "off";
  if (/적합|적정|목적\s*내|용도\s*내|ok|eligible|compliant/.test(s)) return "ok";
  return "unclear";
}

export function changeKind(raw) {
  const s = norm(raw).toLowerCase();
  if (!s || NA.test(s) || /없음|변경\s*없|해당\s*없|무변경|none|no change/.test(s)) return "none";
  if (/미승인|미신청|무단|unapproved/.test(s)) return "unapproved";
  if (/승인|approved/.test(s)) return "approved";
  return "unclear";
}

export function ownKind(raw) {
  const s = norm(raw);
  if (!s || NA.test(s)) return "none";
  if (OK_OWN.test(s)) return "ok";
  if (PART_OWN.test(s)) return "partial";
  if (/미이행|미납|불이행|short|unmet/.test(s)) return "missing";
  const m = s.match(/(\d+)\s*\/\s*(\d+)/);
  if (m) return Number(m[1]) >= Number(m[2]) ? "ok" : "partial";
  if (/%/.test(s)) {
    const p = Number(s.replace(/[^\d.]/g, ""));
    return p >= 100 ? "ok" : p > 0 ? "partial" : "missing";
  }
  return "partial";
}

export function proofKind(raw) {
  const s = norm(raw);
  if (!s || NONE.test(s)) return "missing";
  if (OK_PROOF.test(s)) return "ok";
  if (PART_PROOF.test(s)) return "partial";
  const m = s.match(/(\d+)\s*\/\s*(\d+)/);
  if (m) {
    const a = Number(m[1]), b = Number(m[2]);
    if (b > 0 && a >= b) return "ok";
    return a > 0 ? "partial" : "missing";
  }
  if (/건\s*$/.test(s) || /^\d+$/.test(s)) return "ok";
  return "partial";
}

export function refundPending(raw) {
  const s = norm(raw);
  if (!s || NA.test(s)) return false;
  if (/미반납|보관|이월|유보|반납\s*전|unreturned|held/.test(s)) return true;
  if (/반납|완료|returned/.test(s)) {
    const m = s.match(/(\d+)\s*\/\s*(\d+)/);
    if (m) return Number(m[1]) < Number(m[2]);
    return false;
  }
  const n = parseMoney(s);
  return n != null && n > 0;
}

export function interestPending(raw) {
  const s = norm(raw);
  if (!s || NA.test(s)) return false;
  if (/미처리|미반납|미납|보관|계속\s*보유|unhandled|unreturned/.test(s)) return true;
  return false;
}

export function auditNeeded(amount) {
  return amount != null && amount >= AUDIT_THRESHOLD;
}

export function auditKind(raw, amount) {
  const s = norm(raw);
  const needed = auditNeeded(amount);
  if (!needed) return "not-needed";
  if (!s || NA.test(s)) return "missing";
  if (/미실시|미완|미검증|없|not\s*(done|performed)|none|missing/.test(s)) return "missing";
  if (/완료|실시|적정|verified|done|complete|passed/.test(s)) return "ok";
  return "unclear";
}

/* ── 판정 ─────────────────────────────────────────────── */
const round1 = (v) => Math.round(v * 10) / 10;

export function gradeOf(score) {
  if (score >= 95) return "A+";
  if (score >= 85) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  return "D";
}

export function bandOf(score) {
  if (score >= 95) return "ready";
  if (score >= 75) return "partial";
  return "poor";
}

export function analyze(text, opts = {}) {
  const table = parseTable(text);
  if (!table.ok) return { ok: false, error: table.error };
  const rows = table.rows;
  const findings = [];
  const add = (code, severity, row, data = {}) => {
    let f = findings.find((x) => x.code === code);
    if (!f) {
      f = { code, severity, rows: [], data: {} };
      findings.push(f);
    }
    if (row != null && !f.rows.includes(row)) f.rows.push(row);
    for (const [k, v] of Object.entries(data)) {
      if (Array.isArray(v)) f.data[k] = [...new Set([...(f.data[k] || []), ...v])];
      else if (typeof v === "number") f.data[k] = (f.data[k] || 0) + v;
      else if (f.data[k] === undefined) f.data[k] = v;
    }
    const rank = { high: 3, med: 2, low: 1 };
    if (rank[severity] > rank[f.severity]) f.severity = severity;
  };

  const flags = { grant: new Set(), use: new Set(), proof: new Set(), execute: new Set(), own: new Set(), fund: new Set(), settle: new Set(), manage: new Set() };
  const flag = (axis, row) => flags[axis].add(row);

  const today = opts.today ? new Date(opts.today) : new Date();
  const todayUtc = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 12));

  /* 1 — 교부 결정 */
  const grantDen = rows.length;
  for (const r of rows) {
    const g = parseDate(r.grantedRaw);
    const a = parseMoney(r.amountRaw);
    if (!g) { flag("grant", r.i); add("grant_missing", "high", r.i, { sample: r.grantedRaw }); }
    if (a == null) { flag("grant", r.i); add("grant_amount", "high", r.i, { sample: r.amountRaw }); }
    const dl = parseDate(r.deadlineRaw);
    if (g && dl && g.getTime() > dl.getTime()) {
      flag("grant", r.i);
      add("grant_order", "high", r.i, { days: dayDiff(dl, g) });
    }
  }

  /* 2 — 용도·변경 */
  const useDen = rows.length;
  for (const r of rows) {
    const p = purposeKind(r.purposeRaw);
    if (p === "off") { flag("use", r.i); add("purpose_off", "high", r.i, { sample: r.purposeRaw }); }
    else if (p === "missing") { flag("use", r.i); add("purpose_missing", "med", r.i); }
    else if (p === "unclear") { flag("use", r.i); add("purpose_unclear", "low", r.i, { sample: r.purposeRaw }); }
    const c = changeKind(r.changeRaw);
    if (c === "unapproved") { flag("use", r.i); add("change_unapproved", "high", r.i, { sample: r.changeRaw }); }
    else if (c === "unclear") { flag("use", r.i); add("change_unclear", "med", r.i, { sample: r.changeRaw }); }
  }

  /* 3 — 증빙 */
  const proofDen = rows.length;
  const proofTable = [];
  for (const r of rows) {
    const spent = parseMoney(r.spentRaw);
    const k = proofKind(r.proofRaw);
    let status = "ok";
    if (spent === 0) {
      status = "nospend";
    } else if (k === "missing") { flag("proof", r.i); status = "missing"; add("proof_missing", "high", r.i); }
    else if (k === "partial") { flag("proof", r.i); status = "partial"; add("proof_partial", "med", r.i, { sample: r.proofRaw }); }
    proofTable.push({ i: r.i, status, raw: r.proofRaw });
  }

  /* 4 — 집행·기한 */
  const execDen = rows.length;
  const execTable = [];
  for (const r of rows) {
    const a = parseMoney(r.amountRaw);
    const s = parseMoney(r.spentRaw);
    const dl = parseDate(r.deadlineRaw);
    const lp = parseDate(r.lastpayRaw);
    let status = "ok";
    if (s == null) { flag("execute", r.i); status = "missing"; add("spent_missing", "med", r.i); }
    else if (s === 0) { flag("execute", r.i); status = "nospend"; add("no_spend", "high", r.i); }
    else if (a != null && s > a) { flag("execute", r.i); status = "over"; add("overrun", "high", r.i, { over: s - a }); }
    if (!dl) { flag("execute", r.i); status = "nodeadline"; add("deadline_missing", "high", r.i); }
    if (s != null && s > 0) {
      if (!lp) { flag("execute", r.i); add("lastpay_missing", "med", r.i); }
      else if (dl && lp.getTime() > dl.getTime()) {
        flag("execute", r.i);
        add("late_spend", "high", r.i, { days: dayDiff(dl, lp) });
      }
    }
    execTable.push({ i: r.i, status, spent: s, amount: a, deadline: dl, lastpay: lp });
  }

  /* 5 — 자부담 */
  const ownDen = rows.length;
  for (const r of rows) {
    const k = ownKind(r.ownRaw);
    if (k === "missing") { flag("own", r.i); add("own_missing", "med", r.i); }
    else if (k === "partial") { flag("own", r.i); add("own_partial", "med", r.i, { sample: r.ownRaw }); }
  }

  /* 6 — 이자·잔액 */
  const fundDen = rows.length;
  for (const r of rows) {
    if (interestPending(r.interestRaw)) { flag("fund", r.i); add("interest_pending", "high", r.i, { sample: r.interestRaw }); }
    if (refundPending(r.refundRaw)) { flag("fund", r.i); add("refund_pending", "high", r.i, { sample: r.refundRaw }); }
  }

  /* 7 — 정산 */
  const settleDen = rows.length;
  const settleTable = [];
  for (const r of rows) {
    const end = parseDate(r.endRaw);
    const st = parseDate(r.settledRaw);
    const a = parseMoney(r.amountRaw);
    const ak = auditKind(r.auditRaw, a);
    let status = "ok";
    if (ak === "missing") { flag("settle", r.i); status = "audit"; add("audit_missing", "high", r.i, { amount: a }); }
    if (!end) { flag("settle", r.i); status = "noend"; add("end_missing", "med", r.i); }
    if (st && end && st.getTime() < end.getTime()) {
      flag("settle", r.i);
      status = "order";
      add("settle_order", "med", r.i, { days: dayDiff(st, end) });
    }
    if (end) {
      const due = addMonths(end, SETTLE_MONTHS);
      if (!st) {
        const overdue = dayDiff(due, todayUtc);
        if (overdue >= 0) { flag("settle", r.i); status = "missing"; add("settle_missing", "high", r.i, { days: overdue }); }
      } else if (st.getTime() > due.getTime()) {
        flag("settle", r.i);
        status = "late";
        add("settle_late", "high", r.i, { days: dayDiff(due, st) });
      }
    }
    settleTable.push({ i: r.i, status, due: end ? addMonths(end, SETTLE_MONTHS) : null, settled: st, end });
  }

  /* 8 — 기본·종료 */
  const manageDen = rows.length;
  const ids = new Map();
  for (const r of rows) {
    if (!r.id) { flag("manage", r.i); add("id_missing", "low", r.i); }
    else {
      const key = norm(r.id).toLowerCase();
      if (!ids.has(key)) ids.set(key, []);
      ids.get(key).push(r.i);
    }
    if (!r.org) { flag("manage", r.i); add("org_missing", "high", r.i); }
    if (!r.name) { flag("manage", r.i); add("name_missing", "med", r.i); }
    const g = parseDate(r.grantedRaw);
    const end = parseDate(r.endRaw);
    if (g && end && end.getTime() < g.getTime()) {
      flag("manage", r.i);
      add("end_order", "high", r.i, { days: dayDiff(end, g) });
    }
  }
  for (const [, list] of ids) {
    if (list.length > 1) {
      for (const i of list) { flag("manage", i); add("id_dup", "med", i); }
    }
  }

  /* 축 점수 */
  const den = {
    grant: Math.max(1, grantDen),
    use: Math.max(1, useDen),
    proof: Math.max(1, proofDen),
    execute: Math.max(1, execDen),
    own: Math.max(1, ownDen),
    fund: Math.max(1, fundDen),
    settle: Math.max(1, settleDen),
    manage: Math.max(1, manageDen),
  };
  const fail = Object.fromEntries(Object.entries(flags).map(([k, set]) => [k, set.size]));
  const axes = {};
  for (const a of AXES) {
    const ratio = Math.min(1, fail[a.key] / den[a.key]);
    axes[a.key] = round1(a.max * (1 - ratio));
  }
  const score = round1(AXES.reduce((s, a) => s + axes[a.key], 0));

  /* 행별 점수 */
  const rowScore = [];
  for (const r of rows) {
    let lost = 0;
    const g = parseDate(r.grantedRaw);
    const a = parseMoney(r.amountRaw);
    const dl = parseDate(r.deadlineRaw);
    const s = parseMoney(r.spentRaw);
    const lp = parseDate(r.lastpayRaw);
    const end = parseDate(r.endRaw);
    const st = parseDate(r.settledRaw);
    if (!g) lost += 4;
    if (a == null) lost += 5;
    if (g && dl && g.getTime() > dl.getTime()) lost += 8;
    const p = purposeKind(r.purposeRaw);
    if (p === "off") lost += 16;
    else if (p === "missing") lost += 6;
    else if (p === "unclear") lost += 3;
    const c = changeKind(r.changeRaw);
    if (c === "unapproved") lost += 10;
    else if (c === "unclear") lost += 5;
    const pk = proofKind(r.proofRaw);
    if (s !== 0) {
      if (pk === "missing") lost += 12;
      else if (pk === "partial") lost += 6;
    }
    if (s == null) lost += 4;
    else if (s === 0) lost += 12;
    else if (a != null && s > a) lost += 10;
    if (!dl) lost += 5;
    if (s != null && s > 0) {
      if (!lp) lost += 3;
      else if (dl && lp.getTime() > dl.getTime()) lost += 8;
    }
    const ok = ownKind(r.ownRaw);
    if (ok === "missing") lost += 5;
    else if (ok === "partial") lost += 2.5;
    if (interestPending(r.interestRaw)) lost += 5;
    if (refundPending(r.refundRaw)) lost += 6;
    const ak = auditKind(r.auditRaw, a);
    if (ak === "missing") lost += 6;
    if (!end) lost += 3;
    else {
      const due = addMonths(end, SETTLE_MONTHS);
      if (st && st.getTime() < end.getTime()) lost += 4;
      if (!st && dayDiff(due, todayUtc) >= 0) lost += 8;
      else if (st && st.getTime() > due.getTime()) lost += 10;
    }
    if (!r.org) lost += 4;
    if (!r.name) lost += 2;
    if (g && end && end.getTime() < g.getTime()) lost += 6;
    rowScore.push({ i: r.i, title: r.name || r.id || `#${r.i}`, score: Math.max(0, round1(100 - lost)), lost: round1(lost) });
  }

  const counts = { high: 0, med: 0, low: 0 };
  for (const f of findings) counts[f.severity]++;

  const orgs = new Set(rows.map((r) => norm(r.org)).filter(Boolean));
  const amounts = rows.map((r) => parseMoney(r.amountRaw)).filter((v) => v != null);
  const stats = {
    rows: rows.length,
    orgs: orgs.size,
    total: amounts.reduce((x, y) => x + y, 0),
    audited: rows.filter((r) => auditKind(r.auditRaw, parseMoney(r.amountRaw)) === "ok").length,
    needsAudit: rows.filter((r) => auditNeeded(parseMoney(r.amountRaw))).length,
    settled: settleTable.filter((x) => x.status === "ok").length,
    late: settleTable.filter((x) => x.status === "late" || x.status === "missing").length,
    findings: findings.length,
    highCount: counts.high,
    medCount: counts.med,
    lowCount: counts.low,
    worst: rowScore.slice().sort((x, y) => x.score - y.score)[0] || null,
    avgRow: round1(rowScore.reduce((s, x) => s + x.score, 0) / Math.max(1, rowScore.length)),
  };

  const order = { high: 0, med: 1, low: 2 };
  findings.sort((a, b) => order[a.severity] - order[b.severity]);

  return {
    ok: true, score, grade: gradeOf(score), band: bandOf(score), axes, findings,
    rows, rowScore, proofTable, execTable, settleTable, stats, ruleDate: RULE_DATE, version: VERSION,
  };
}

export function toCsv(r, lang = "ko") {
  const en = lang === "en";
  const head = en
    ? ["Row", "Programme", "Recipient", "Award", "Spent", "Deadline", "Purpose", "Proof", "Settled", "Row score"]
    : ["행", "보조사업명", "보조사업자", "교부금액", "집행액", "집행기한", "용도", "증빙", "정산", "행 점수"];
  const lines = [head.join(",")];
  for (const row of r.rows) {
    const pr = r.proofTable.find((x) => x.i === row.i) || { status: "missing" };
    const se = r.settleTable.find((x) => x.i === row.i) || { status: "missing" };
    const rs = r.rowScore.find((x) => x.i === row.i) || { score: 0 };
    const cells = [
      String(row.i),
      row.name,
      row.org,
      row.amountRaw,
      row.spentRaw,
      row.deadlineRaw,
      row.purposeRaw,
      pr.status === "ok" ? (en ? "complete" : "완비") : pr.status === "partial" ? (en ? "partial" : "일부") : (en ? "missing" : "없음"),
      se.status === "ok" ? (en ? "on time" : "적시") : se.status === "late" ? (en ? "late" : "지연") : se.status === "audit" ? (en ? "audit missing" : "검증 누락") : (en ? "open" : "미제출"),
      rs.score.toFixed(1),
    ];
    lines.push(cells.map((c) => (/[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : String(c))).join(","));
  }
  return lines.join("\n") + "\n";
}
