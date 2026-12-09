/*!
 * app.js — Grantcheck 화면. 셈은 grantcheck.js, 이 파일은 입력·그리기·내보내기만 한다.
 */
import {
  analyze, toCsv, AXES, VERSION, RULE_DATE, SETTLE_MONTHS, AUDIT_THRESHOLD,
  parseMoney, formatMoney, purposeKind, proofKind, changeKind, auditKind,
  refundPending, interestPending,
} from "./grantcheck.js";
import { sample } from "../data/samples.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const EN = document.documentElement.lang === "en";
const NF = new Intl.NumberFormat(EN ? "en-US" : "ko-KR");

let state = null;
let filter = "all";
let codeFilter = "all";

const d1 = (v) => Number(v).toFixed(1);
const money = (v) => formatMoney(v, EN ? "en" : "ko");

const T = {
  ko: {
    ready: (s) => `사업 ${NF.format(s.stats.rows)}건 · 사업자 ${NF.format(s.stats.orgs)}곳 · 교부액 ${money(s.stats.total)} · 정산 적시 ${NF.format(s.stats.settled)} · 규칙 ${s.ruleDate}`,
    empty: "대장을 기다리는 중입니다.",
    noDoc: "판정할 대장이 없습니다.",
    badHeader: "머리글에서 보조사업명(또는 사업번호) 열을 찾지 못했습니다. 첫 줄에 열 이름을 적어 주세요.",
    emptyTable: "대장에 읽을 행이 없습니다.",
    scoreNote: (v) => `규칙 ${v}`,
    axesNote: (p) => `${p} / 8 신호`,
    sev: { high: "높음", med: "보통", low: "낮음" },
    noFindings: "지적한 자리가 없습니다. 남은 것은 증빙과 집행 내용을 눈으로 확인하는 몫입니다.",
    axes: AXES.reduce((o, s) => ({ ...o, [s.key]: s.ko }), {}),
    code: {
      grant_missing: { title: () => "교부일이 없습니다", text: (d) => `${NF.format(d.n)}건에 교부일이 없습니다. 교부 결정일을 적어야 집행과 정산의 기산점을 알 수 있습니다.` },
      grant_amount: { title: () => "교부금액이 없습니다", text: (d) => `${NF.format(d.n)}건에 교부금액이 없습니다. 금액이 없으면 초과 집행과 1억원 검증 대상도 가릴 수 없습니다.` },
      grant_order: { title: () => "집행기한이 교부일보다 앞섭니다", text: (d) => `${NF.format(d.n)}건은 교부일이 집행기한보다 ${NF.format(d.days || 1)}일 늦습니다. 교부 결정과 기한을 다시 확인하세요.` },
      purpose_off: { title: () => "용도 외 사용이 적혀 있습니다", text: (d) => `${NF.format(d.n)}건의 용도가 “${d.sample || "목적 외"}”입니다. 보조금을 다른 용도에 사용하면 5년 이하 징역 또는 5천만원 이하 벌금에 처해질 수 있습니다.` },
      purpose_missing: { title: () => "용도가 비었습니다", text: (d) => `${NF.format(d.n)}건에 용도가 없습니다. 교부 결정의 사업 내용과 같은 용도를 적어야 합니다.` },
      purpose_unclear: { title: () => "용도를 알 수 없습니다", text: (d) => `${NF.format(d.n)}건이 “${d.sample || "—"}”로만 적혀 있습니다. 적합·목적 외처럼 판단할 수 있게 적어 주세요.` },
      change_unapproved: { title: () => "변경 승인이 없습니다", text: (d) => `${NF.format(d.n)}건에 변경이 적혀 있지만 승인 기록이 없습니다. 사업 내용·사업비 변경은 교부 결정의 변경을 받아야 합니다.` },
      change_unclear: { title: () => "변경 승인 여부가 불명확합니다", text: (d) => `${NF.format(d.n)}건이 “${d.sample || "변경"}”로만 적혀 있습니다. 변경 승인을 받았는지 적어 주세요.` },
      proof_missing: { title: () => "증빙이 없습니다", text: (d) => `${NF.format(d.n)}건에 집행했지만 증빙이 없습니다. 세금계산서·영수증 등 지출을 뒷받침하는 자료가 필요합니다.` },
      proof_partial: { title: () => "증빙이 일부만 있습니다", text: (d) => `${NF.format(d.n)}건의 증빙이 일부입니다. 빠진 집행 건을 채우세요.` },
      spent_missing: { title: () => "집행액이 비었습니다", text: (d) => `${NF.format(d.n)}건에 집행액이 없습니다. 집행이 없으면 0으로 적어 주세요.` },
      no_spend: { title: () => "집행이 없습니다", text: (d) => `${NF.format(d.n)}건의 집행액이 0입니다. 사업을 하지 않았다면 교부 결정을 취소하거나 반납해야 합니다.` },
      overrun: { title: () => "교부금액보다 많이 집행했습니다", text: (d) => `${NF.format(d.n)}건이 교부금액을 ${money(d.over || 0)} 넘겨 집행했습니다. 초과분의 재원과 승인을 확인하세요.` },
      deadline_missing: { title: () => "집행기한이 없습니다", text: (d) => `${NF.format(d.n)}건에 집행기한이 없습니다. 언제까지 쓸 수 있는지 적어야 기한 후 집행을 가릴 수 있습니다.` },
      lastpay_missing: { title: () => "최종집행일이 없습니다", text: (d) => `${NF.format(d.n)}건에 최종집행일이 없습니다. 마지막 지출일을 적어 주세요.` },
      late_spend: { title: () => "집행기한 뒤에 집행했습니다", text: (d) => `${NF.format(d.n)}건이 집행기한을 ${NF.format(d.days || 1)}일 넘겨 집행했습니다. 기한 후 집행은 반납 대상이 될 수 있습니다.` },
      own_missing: { title: () => "자부담을 이행하지 않았습니다", text: (d) => `${NF.format(d.n)}건에 자부담 미이행이 적혀 있습니다. 교부 결정의 자부담 조건을 확인하세요.` },
      own_partial: { title: () => "자부담이 일부만 이행됐습니다", text: (d) => `${NF.format(d.n)}건의 자부담이 일부입니다. 약정한 비율만큼 채웠는지 확인하세요.` },
      interest_pending: { title: () => "이자를 처리하지 않았습니다", text: (d) => `${NF.format(d.n)}건에 미처리 이자가 있습니다. 보조금에서 발생한 이자는 반납하거나 정해진 절차로 처리해야 합니다.` },
      refund_pending: { title: () => "잔액을 반납하지 않았습니다", text: (d) => `${NF.format(d.n)}건에 반납하지 않은 잔액이 있습니다. 집행하지 않은 보조금은 반납해야 합니다.` },
      audit_missing: { title: () => "정산 검증을 받지 않았습니다", text: (d) => `${NF.format(d.n)}건은 보조금이 1억원 이상인데 정산보고서 검증 기록이 없습니다. 감사인의 검증을 받아야 합니다.` },
      end_missing: { title: () => "사업 종료일이 없습니다", text: (d) => `${NF.format(d.n)}건에 사업 종료일이 없습니다. 종료일이 없으면 정산 기한을 셀 수 없습니다.` },
      settle_order: { title: () => "정산서가 종료일보다 앞섭니다", text: (d) => `${NF.format(d.n)}건은 정산서 제출일이 사업 종료일보다 ${NF.format(Math.abs(d.days || 1))}일 앞섭니다. 날짜를 확인하세요.` },
      settle_missing: { title: () => "정산서가 제출되지 않았습니다", text: (d) => `${NF.format(d.n)}건은 정산 기한이 ${NF.format(d.days || 1)}일 지났는데 제출 기록이 없습니다. 늦게 내면 다음 보조금이 삭감될 수 있습니다.` },
      settle_late: { title: () => "정산서가 기한을 넘겼습니다", text: (d) => `${NF.format(d.n)}건이 정산 기한을 ${NF.format(d.days || 1)}일 넘겨 제출됐습니다. 3개월 이상 늦으면 다음 보조금이 삭감될 수 있습니다.` },
      id_missing: { title: () => "사업번호가 없습니다", text: (d) => `${NF.format(d.n)}건에 사업번호가 없습니다. 교부 결정·정산서와 맞추려면 번호가 필요합니다.` },
      id_dup: { title: () => "사업번호가 겹칩니다", text: (d) => `${NF.format(d.n)}건이 같은 사업번호를 씁니다. 사업마다 하나씩 부여하세요.` },
      org_missing: { title: () => "보조사업자가 없습니다", text: (d) => `${NF.format(d.n)}건에 보조사업자가 비어 있습니다. 교부 결정의 상대방을 적어야 합니다.` },
      name_missing: { title: () => "보조사업명이 없습니다", text: (d) => `${NF.format(d.n)}건에 사업명이 없습니다. 교부 결정의 사업명을 적어 주세요.` },
      end_order: { title: () => "종료일이 교부일보다 앞섭니다", text: (d) => `${NF.format(d.n)}건은 종료일이 교부일보다 ${NF.format(Math.abs(d.days || 1))}일 앞섭니다. 날짜를 확인하세요.` },
    },
    fixLost: (v) => `−${d1(v)}점`,
    fixEmpty: "잃은 점수가 없습니다. 남은 것은 증빙과 집행 내용을 눈으로 확인하는 몫입니다.",
    fixNote: (n) => `${NF.format(n)}건 확인`,
    next: {
      grant: "교부일·교부금액·집행기한을 교부 결정서와 같은 값으로 적고, 기한이 교부일보다 뒤인지 확인합니다.",
      use: "용도를 교부 결정의 사업 내용과 같게 적고, 내용이나 사업비를 바꿨다면 변경 승인을 받아 적습니다.",
      proof: "집행 건마다 세금계산서·영수증을 갖추고 증빙 건수를 대장에 적습니다.",
      execute: "집행기한 안에 집행하고, 초과 집행분의 재원과 승인을 확인합니다.",
      own: "교부 결정의 자부담 조건만큼 자부담을 집행하고 금액을 남깁니다.",
      fund: "보조금 통장의 이자를 계산해 반납하거나 정해진 절차로 처리하고, 잔액을 반납합니다.",
      settle: "종료일부터 2개월 안에 정산보고서를 내고, 1억원 이상이면 감사인 검증을 붙입니다.",
      manage: "사업번호·사업명·보조사업자·종료일을 채우고, 종료일이 교부일보다 뒤인지 확인합니다.",
    },
    report: (r) => [
      `보조사업 ${NF.format(r.stats.rows)}건(보조사업자 ${NF.format(r.stats.orgs)}곳, 교부액 합계 ${money(r.stats.total)})의 교부 결정·용도·증빙·집행·자부담·이자·정산·기본 정보를 여덟 신호, 규칙 ${r.ruleDate}에 견주었습니다.`,
      `정산서를 기한 안에 낸 사업은 ${NF.format(r.stats.settled)}건이고, 정산이 늦거나 제출 기록이 없는 사업은 ${NF.format(r.stats.late)}건입니다. 1억원 이상이라 검증이 필요한 사업은 ${NF.format(r.stats.needsAudit)}건입니다.`,
      `지적은 모두 ${NF.format(r.stats.findings)}가지(높음 ${NF.format(r.stats.highCount)}·보통 ${NF.format(r.stats.medCount)}·낮음 ${NF.format(r.stats.lowCount)})이고, 행 평균은 ${d1(r.stats.avgRow)}점입니다.`,
      `판정은 ${r.score.toFixed(1)} ${r.grade}입니다: ${AXES.map((s) => `${s.ko} ${d1(r.axes[s.key])}/${s.max}`).join(" · ")}.`,
      "이 도구는 대장에 적힌 값만 봅니다. 증빙의 진위, 집행의 실제 내용, 보조금 통장의 이자 계산, 변경 승인의 적법성, 중요재산의 처분 승인은 확인하지 못합니다. 기준은 「보조금 관리에 관한 법률」 제17조·제22조·제27조·제31조와 같은 법 시행령 제12조·제12조의2이며, 지방자치단체의 보조금은 지방재정법과 지방보조금 관리기준이 우선합니다. 이 페이지는 법률 자문이 아닙니다.",
    ],
    copied: "복사했습니다.",
    copyFail: "복사하지 못했습니다. 문장을 골라 직접 복사해 주세요.",
    savedMd: "Markdown을 저장했습니다.",
    savedCsv: "CSV를 저장했습니다.",
    fileBig: "파일이 2MB를 넘습니다. 필요한 부분만 붙여넣어 주세요.",
    fileOk: (n) => `${NF.format(n)}행을 읽었습니다.`,
    fileError: "파일을 읽지 못했습니다.",
    mapNote: (a) => `${NF.format(a)}행`,
    identNote: (n) => `${NF.format(n)}행`,
    identEmpty: "조건에 맞는 행이 없습니다.",
    identHint: (n) => (n ? `${NF.format(n)}행을 보여 줍니다. 판정 칸이 “확인”이면 그 행의 용도·증빙·정산 중 하나가 어긋났습니다.` : "—"),
    band: {
      ready: "그대로 두어도 되는 대장 — 남은 것은 증빙 원본 확인",
      partial: "손볼 행이 있는 대장 — 점수가 낮은 행부터",
      poor: "먼저 고칠 곳이 많은 대장 — 용도와 정산",
    },
    headers: { row: "행", project: "사업", purpose: "용도", proof: "증빙", spent: "집행", settle: "정산", verdict: "판정" },
    verdict: { ok: "정상", check: "확인", missing: "없음" },
    proof: { ok: "완비", partial: "일부", missing: "없음", nospend: "집행 없음" },
    settle: { ok: "적시", late: "지연", missing: "미제출", audit: "검증 누락", order: "순서 오류", noend: "종료일 없음" },
    props: { use: "용도", proof: "증빙", settle: "정산" },
  },
  en: {
    ready: (s) => `${NF.format(s.stats.rows)} projects · ${NF.format(s.stats.orgs)} recipients · ${money(s.stats.total)} awarded · settled on time ${NF.format(s.stats.settled)} · rules ${s.ruleDate}`,
    empty: "Waiting for a ledger.",
    noDoc: "No ledger to judge.",
    badHeader: "No programme (or project) column was found in the header. Put the column names on the first line.",
    emptyTable: "The ledger has no readable row.",
    scoreNote: (v) => `rules ${v}`,
    axesNote: (p) => `${p} / 8 signals`,
    sev: { high: "High", med: "Medium", low: "Low" },
    noFindings: "Nothing was flagged. What remains is checking the evidence and the spending by eye.",
    axes: AXES.reduce((o, s) => ({ ...o, [s.key]: s.en }), {}),
    code: {
      grant_missing: { title: () => "No award date", text: (d) => `${NF.format(d.n)} projects have no award date. It fixes when spending and settlement begin.` },
      grant_amount: { title: () => "No award amount", text: (d) => `${NF.format(d.n)} projects have no amount. Without it, over-spending and the 100M won audit line cannot be judged.` },
      grant_order: { title: () => "The deadline precedes the award", text: (d) => `${NF.format(d.n)} projects were awarded ${NF.format(d.days || 1)} days after their spending deadline. Check the decision and the deadline.` },
      purpose_off: { title: () => "Off-purpose use is recorded", text: (d) => `${NF.format(d.n)} projects say “${d.sample || "off-purpose"}”. Using a subsidy for another purpose can bring up to five years in prison or a 50M won fine.` },
      purpose_missing: { title: () => "No purpose recorded", text: (d) => `${NF.format(d.n)} projects have no purpose. Record the purpose stated in the award decision.` },
      purpose_unclear: { title: () => "The purpose cannot be read", text: (d) => `${NF.format(d.n)} projects only say “${d.sample || "—"}”. Write compliant or off-purpose so it can be judged.` },
      change_unapproved: { title: () => "A change was not approved", text: (d) => `${NF.format(d.n)} projects record a change with no approval. Changes to the work or its budget need an amended award decision.` },
      change_unclear: { title: () => "Change approval is unclear", text: (d) => `${NF.format(d.n)} projects only say “${d.sample || "change"}”. Record whether the change was approved.` },
      proof_missing: { title: () => "No evidence", text: (d) => `${NF.format(d.n)} projects spent money with no evidence. Invoices or receipts must support each payment.` },
      proof_partial: { title: () => "Only partial evidence", text: (d) => `${NF.format(d.n)} projects hold partial evidence. Fill in the missing payments.` },
      spent_missing: { title: () => "No spending amount", text: (d) => `${NF.format(d.n)} projects have no spending figure. Write 0 when nothing was spent.` },
      no_spend: { title: () => "Nothing was spent", text: (d) => `${NF.format(d.n)} projects spent nothing. If the work did not happen, cancel the award or return the grant.` },
      overrun: { title: () => "Spent beyond the award", text: (d) => `${NF.format(d.n)} projects spent ${money(d.over || 0)} beyond the award. Check the source and approval for the excess.` },
      deadline_missing: { title: () => "No spending deadline", text: (d) => `${NF.format(d.n)} projects have no deadline. Without it, late spending cannot be spotted.` },
      lastpay_missing: { title: () => "No last payment date", text: (d) => `${NF.format(d.n)} projects have no last payment date. Record the final payment.` },
      late_spend: { title: () => "Spent after the deadline", text: (d) => `${NF.format(d.n)} projects spent ${NF.format(d.days || 1)} days after the deadline. Late spending may have to be returned.` },
      own_missing: { title: () => "Own share not met", text: (d) => `${NF.format(d.n)} projects record an unmet own share. Check the condition in the award decision.` },
      own_partial: { title: () => "Own share only partly met", text: (d) => `${NF.format(d.n)} projects met part of their own share. Check it against the agreed ratio.` },
      interest_pending: { title: () => "Interest not handled", text: (d) => `${NF.format(d.n)} projects hold unhandled interest. Interest earned on a grant must be returned or handled as prescribed.` },
      refund_pending: { title: () => "Balance not returned", text: (d) => `${NF.format(d.n)} projects hold an unreturned balance. Grant money not spent must be returned.` },
      audit_missing: { title: () => "Settlement not verified", text: (d) => `${NF.format(d.n)} projects are above 100M won but show no auditor verification. The settlement must be verified.` },
      end_missing: { title: () => "No closing date", text: (d) => `${NF.format(d.n)} projects have no closing date. Without it the settlement deadline cannot be counted.` },
      settle_order: { title: () => "Settlement predates closing", text: (d) => `${NF.format(d.n)} projects filed the settlement ${NF.format(Math.abs(d.days || 1))} days before closing. Check the dates.` },
      settle_missing: { title: () => "Settlement not filed", text: (d) => `${NF.format(d.n)} projects are ${NF.format(d.days || 1)} days past the settlement deadline with no filing. A late filing can cut the next grant.` },
      settle_late: { title: () => "Settlement filed late", text: (d) => `${NF.format(d.n)} projects filed ${NF.format(d.days || 1)} days after the deadline. Three months or more can cut the next grant.` },
      id_missing: { title: () => "No project number", text: (d) => `${NF.format(d.n)} projects have no number. A number ties the award and the settlement together.` },
      id_dup: { title: () => "Project numbers overlap", text: (d) => `${NF.format(d.n)} projects share one number. Give each project its own.` },
      org_missing: { title: () => "No recipient", text: (d) => `${NF.format(d.n)} projects have no recipient. Record the party named in the award decision.` },
      name_missing: { title: () => "No programme name", text: (d) => `${NF.format(d.n)} projects have no name. Record the name used in the award decision.` },
      end_order: { title: () => "Closing precedes the award", text: (d) => `${NF.format(d.n)} projects close ${NF.format(Math.abs(d.days || 1))} days before they were awarded. Check the dates.` },
    },
    fixLost: (v) => `−${d1(v)} pts`,
    fixEmpty: "No points lost. What remains is checking the evidence and the spending by eye.",
    fixNote: (n) => `${NF.format(n)} to check`,
    next: {
      grant: "Record the award date, amount and deadline exactly as in the decision, and check the deadline follows the award.",
      use: "Match the purpose to the award decision, and record the approval for any change to the work or budget.",
      proof: "Keep an invoice or receipt for every payment and record the count in the ledger.",
      execute: "Spend within the deadline and check the source and approval for any excess.",
      own: "Meet the own-share condition in the award decision and record the amount.",
      fund: "Calculate interest on the grant account and return or handle it as prescribed; return any balance.",
      settle: "File the settlement within two months of closing, with auditor verification above 100M won.",
      manage: "Fill in the number, name, recipient and closing date, and check closing follows the award.",
    },
    report: (r) => [
      `${NF.format(r.stats.rows)} subsidised projects (${NF.format(r.stats.orgs)} recipients, ${money(r.stats.total)} awarded) were judged on award, purpose, evidence, spending, own share, interest, settlement and identity against eight signals, rules ${r.ruleDate}.`,
      `${NF.format(r.stats.settled)} projects settled on time and ${NF.format(r.stats.late)} are late or unfiled. ${NF.format(r.stats.needsAudit)} are above 100M won and need auditor verification.`,
      `${NF.format(r.stats.findings)} kinds of finding were raised (${NF.format(r.stats.highCount)} high, ${NF.format(r.stats.medCount)} medium, ${NF.format(r.stats.lowCount)} low); the average row scores ${d1(r.stats.avgRow)}.`,
      `The verdict is ${r.score.toFixed(1)} ${r.grade}: ${AXES.map((s) => `${s.en} ${d1(r.axes[s.key])}/${s.max}`).join(" · ")}.`,
      "This tool sees only the values written in the ledger. It cannot confirm the authenticity of evidence, what the money actually bought, the interest calculation on the grant account, the lawfulness of a change approval, or approval to dispose of significant property. The rules follow Articles 17, 22, 27 and 31 of the Subsidy Management Act and Articles 12 and 12-2 of its Enforcement Decree; for local government subsidies, the Local Finance Act and local subsidy standards come first. This page is not legal advice.",
    ],
    copied: "Copied.",
    copyFail: "Could not copy. Select the text and copy it yourself.",
    savedMd: "Markdown saved.",
    savedCsv: "CSV saved.",
    fileBig: "The file is over 2 MB. Paste only the part you need.",
    fileOk: (n) => `Read ${NF.format(n)} rows.`,
    fileError: "Could not read the file.",
    mapNote: (a) => `${NF.format(a)} rows`,
    identNote: (n) => `${NF.format(n)} rows`,
    identEmpty: "No row matches the filter.",
    identHint: (n) => (n ? `${NF.format(n)} rows shown. A verdict of “check” means one of purpose, evidence or settlement is wrong in that row.` : "—"),
    band: {
      ready: "A ledger fit to leave as it is — what remains is checking the original evidence",
      partial: "Rows to work on — start with the lowest score",
      poor: "Many places to fix first — purpose and settlement",
    },
    headers: { row: "Row", project: "Programme", purpose: "Purpose", proof: "Evidence", spent: "Spent", settle: "Settlement", verdict: "Verdict" },
    verdict: { ok: "ok", check: "check", missing: "missing" },
    proof: { ok: "complete", partial: "partial", missing: "missing", nospend: "no spend" },
    settle: { ok: "on time", late: "late", missing: "unfiled", audit: "audit missing", order: "date order", noend: "no closing" },
    props: { use: "purpose", proof: "evidence", settle: "settlement" },
  },
};

const t = T[EN ? "en" : "ko"];
const signalName = (key) => t.axes[key] || key;

function renderEmpty() {
  for (const id of ["#score", "#grade"]) $(id).textContent = "—";
  $("#gate").textContent = t.noDoc;
  $("#gate").dataset.pass = "0";
  for (const id of ["#c-high", "#c-med", "#c-low", "#k-rows"]) $(id).textContent = "0";
  for (const id of ["#k-avg", "#k-worst", "#k-flagged"]) $(id).textContent = "—";
  for (const id of ["#axis-bars", "#findings", "#row-chart", "#fix-cards", "#fix-list", "#report-body"]) $(id).innerHTML = "";
  $("#ident-table tbody").innerHTML = "";
  $("#map-note").textContent = "—";
  $("#ident-note").textContent = "—";
  $("#ident-hint").textContent = "—";
}

function run() {
  state = analyze($("#doc-text").value, {});
  render();
}

function render() {
  const r = state;
  if (!r || r.ok === false) {
    if (r && r.error === "header") $("#input-status").textContent = t.badHeader;
    else if (r && r.error === "empty") $("#input-status").textContent = t.emptyTable;
    renderEmpty();
    return;
  }
  $("#input-status").textContent = t.ready(r);
  $("#score").textContent = r.score.toFixed(1);
  $("#grade").textContent = r.grade;
  $("#grade").dataset.grade = r.grade;
  $("#score-note").textContent = t.scoreNote(r.ruleDate);
  const full = AXES.filter((s) => r.axes[s.key] >= s.max * 0.9).length;
  $("#axes-note").textContent = t.axesNote(full);
  $("#gate").textContent = t.band[r.band];
  $("#gate").dataset.pass = r.band === "ready" ? "1" : "0";
  $("#c-high").textContent = String(r.stats.highCount);
  $("#c-med").textContent = String(r.stats.medCount);
  $("#c-low").textContent = String(r.stats.lowCount);

  renderAxes(r);
  renderFindings(r);
  renderRowChart(r);
  renderIdentTable(r);
  renderFixes(r);
  renderReport(r);
}

function renderAxes(r) {
  const box = $("#axis-bars");
  box.innerHTML = "";
  for (const s of AXES) {
    const v = r.axes[s.key];
    const row = document.createElement("div");
    row.className = "axis";
    row.dataset.on = v >= s.max * 0.9 ? "1" : "0";
    const name = document.createElement("span");
    name.className = "axis__name";
    name.textContent = signalName(s.key);
    const track = document.createElement("span");
    track.className = "axis__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, (v / s.max) * 100))}%`;
    track.appendChild(fill);
    const val = document.createElement("span");
    val.className = "axis__val";
    val.textContent = `${v.toFixed(1)} / ${s.max}`;
    row.append(name, track, val);
    box.appendChild(row);
  }
}

function findingText(f) {
  const c = t.code[f.code] || { title: () => f.code, text: () => "" };
  const data = { ...f.data, n: f.rows.length || f.data.n || 0 };
  return { title: c.title(data), text: c.text(data) };
}

function renderFindings(r) {
  const box = $("#findings");
  box.innerHTML = "";
  const list = r.findings.filter((f) => filter === "all" || f.severity === filter);
  if (!list.length) {
    const li = document.createElement("li");
    li.className = "finding--empty";
    li.textContent = t.noFindings;
    box.appendChild(li);
    return;
  }
  for (const f of list) {
    const { title, text } = findingText(f);
    const li = document.createElement("li");
    li.dataset.sev = f.severity;
    const badge = document.createElement("span");
    badge.className = "sev";
    badge.dataset.sev = f.severity;
    badge.textContent = t.sev[f.severity];
    const body = document.createElement("div");
    body.className = "finding__body";
    const head = document.createElement("div");
    head.className = "finding__head";
    const h = document.createElement("b");
    h.className = "finding__title";
    h.textContent = title;
    head.appendChild(h);
    if (f.rows.length) {
      const where = document.createElement("span");
      where.className = "finding__line";
      where.textContent = EN
        ? `row ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` +${f.rows.length - 8}` : ""}`
        : `행 ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` 외 ${f.rows.length - 8}` : ""}`;
      head.appendChild(where);
    }
    const p = document.createElement("p");
    p.className = "finding__text";
    p.textContent = text;
    body.append(head, p);
    li.append(badge, body);
    box.appendChild(li);
  }
}

function renderRowChart(r) {
  const box = $("#row-chart");
  box.innerHTML = "";
  $("#map-note").textContent = t.mapNote(r.stats.rows);
  for (const row of r.rowScore) {
    const el = document.createElement("div");
    el.className = "srow";
    el.dataset.status = row.score >= 90 ? "ok" : row.score >= 75 ? "watch" : "tight";
    el.title = `${row.i}. ${row.title}`;
    const name = document.createElement("span");
    name.className = "srow__name";
    name.textContent = String(row.i).padStart(2, "0");
    const track = document.createElement("span");
    track.className = "srow__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, row.score))}%`;
    track.appendChild(fill);
    const mark = document.createElement("b");
    mark.className = "srow__cap";
    mark.style.left = "90%";
    track.appendChild(mark);
    const val = document.createElement("span");
    val.className = "srow__val";
    val.textContent = d1(row.score);
    el.append(name, track, val);
    box.appendChild(el);
  }
  $("#k-rows").textContent = NF.format(r.stats.rows);
  $("#k-avg").textContent = d1(r.stats.avgRow);
  const worst = r.stats.worst;
  $("#k-worst").textContent = worst ? `${d1(worst.score)}` : "—";
  $("#k-worst").title = worst ? `${worst.i}. ${worst.title}` : "";
  $("#k-flagged").textContent = NF.format(r.rowScore.filter((x) => x.score < 90).length);
}

function badFlags(r, row) {
  const p = purposeKind(row.purposeRaw);
  const c = changeKind(row.changeRaw);
  const proof = r.proofTable.find((x) => x.i === row.i) || { status: "missing" };
  const settle = r.settleTable.find((x) => x.i === row.i) || { status: "missing" };
  const spent = parseMoney(row.spentRaw);
  return {
    use: p !== "ok" || c === "unapproved" || c === "unclear",
    proof: spent !== 0 && proof.status !== "ok",
    settle: settle.status !== "ok",
  };
}

function renderIdentTable(r) {
  const tb = $("#ident-table tbody");
  tb.innerHTML = "";
  const rows = r.rows.filter((row) => {
    if (codeFilter === "all") return true;
    const f = badFlags(r, row);
    return Boolean(f[codeFilter]);
  });
  $("#ident-note").textContent = t.identNote(rows.length);
  $("#ident-hint").textContent = t.identHint(rows.length);
  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.textContent = t.identEmpty;
    tr.appendChild(td);
    tb.appendChild(tr);
    return;
  }
  for (const row of rows) {
    const proof = r.proofTable.find((x) => x.i === row.i) || { status: "missing" };
    const settle = r.settleTable.find((x) => x.i === row.i) || { status: "missing" };
    const flags = badFlags(r, row);
    const verdict = flags.use || flags.proof || flags.settle ? "check" : "ok";
    const cells = [
      [`${row.i}. ${row.name || row.id}`, ""],
      [row.purposeRaw || "—", flags.use ? "bad" : ""],
      [t.proof[proof.status] || proof.status, flags.proof ? "bad" : ""],
      [row.spentRaw ? money(parseMoney(row.spentRaw)) : "—", ""],
      [t.settle[settle.status] || settle.status, flags.settle ? "bad" : ""],
      [t.verdict[verdict], verdict === "ok" ? "ok" : "bad"],
    ];
    const tr = document.createElement("tr");
    for (const [text, cls] of cells) {
      const td = document.createElement("td");
      td.textContent = String(text);
      if (cls) td.dataset.k = cls;
      tr.appendChild(td);
    }
    tb.appendChild(tr);
  }
}

function renderFixes(r) {
  const box = $("#fix-cards");
  box.innerHTML = "";
  const ranked = AXES.map((s) => ({ s, lost: Math.round((s.max - r.axes[s.key]) * 10) / 10 })).sort((x, y) => y.lost - x.lost);
  const top = ranked.filter((x) => x.lost > 0.05).slice(0, 3);
  if (!top.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = t.fixEmpty;
    box.appendChild(p);
  }
  top.forEach(({ s, lost }, i) => {
    const card = document.createElement("article");
    card.className = "fixcard";
    const num = document.createElement("span");
    num.className = "fixcard__num";
    num.textContent = String(i + 1).padStart(2, "0");
    const h = document.createElement("h3");
    h.textContent = signalName(s.key);
    const lostEl = document.createElement("span");
    lostEl.className = "fixcard__lost";
    lostEl.textContent = t.fixLost(lost);
    const next = document.createElement("p");
    next.className = "fixcard__next";
    next.textContent = t.next[s.key];
    card.append(num, h, lostEl, next);
    box.appendChild(card);
  });

  const ol = $("#fix-list");
  ol.innerHTML = "";
  for (const f of r.findings.slice(0, 12)) {
    const { title, text } = findingText(f);
    const li = document.createElement("li");
    li.textContent = `${title} — ${text}`;
    ol.appendChild(li);
  }
  $("#fix-note").textContent = t.fixNote(r.findings.length);
}

function renderReport(r) {
  const ol = $("#report-body");
  ol.innerHTML = "";
  for (const line of t.report(r)) {
    const li = document.createElement("li");
    li.textContent = line;
    ol.appendChild(li);
  }
}

function reportText() {
  if (!state || state.ok === false) return "";
  return t.report(state).map((l, i) => `${i + 1}. ${l}`).join("\n");
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function copyText(text, statusEl) {
  try {
    await navigator.clipboard.writeText(text);
    statusEl.textContent = t.copied;
  } catch (e) {
    statusEl.textContent = t.copyFail;
  }
}

function useSample(kind, focus = true) {
  $("#doc-text").value = sample(kind, EN ? "en" : "ko");
  run();
  if (focus) $("#doc-text").focus({ preventScroll: true });
}

function wire() {
  $("#run-btn").addEventListener("click", run);
  $("#clear-btn").addEventListener("click", () => {
    $("#doc-text").value = "";
    state = null;
    renderEmpty();
    $("#input-status").textContent = t.empty;
    $("#doc-text").focus();
  });
  $("#sample-bad").addEventListener("click", () => useSample("bad"));
  $("#sample-bad-2").addEventListener("click", () => useSample("bad"));
  $("#sample-clean").addEventListener("click", () => useSample("clean"));

  $("#file-input").addEventListener("change", async (e) => {
    const file = (e.target.files || [])[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      $("#input-status").textContent = t.fileBig;
      return;
    }
    try {
      const text = await file.text();
      $("#doc-text").value = text;
      $("#input-status").textContent = t.fileOk(text.split(/\r?\n/).filter((l) => l.trim()).length - 1);
      run();
    } catch (err) {
      $("#input-status").textContent = t.fileError;
    }
  });

  $$(".seg").forEach((b) => {
    b.addEventListener("click", () => {
      filter = b.dataset.sev;
      $$(".seg").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderFindings(state);
    });
  });

  $$(".seg2[data-code]").forEach((b) => {
    b.addEventListener("click", () => {
      codeFilter = b.dataset.code;
      $$(".seg2[data-code]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderIdentTable(state);
    });
  });

  $("#copy-report").addEventListener("click", () => copyText(reportText(), $("#report-status")));
  $("#export-md").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    const md = `# ${EN ? "Subsidy ledger verdict — Grantcheck" : "보조금 집행·정산 판정 — Grantcheck"}\n\n` + t.report(state).map((l) => `- ${l}`).join("\n") + "\n";
    download("grantcheck-report.md", md, "text/markdown;charset=utf-8");
    $("#report-status").textContent = t.savedMd;
  });
  $("#export-csv").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    download("grantcheck-ledger.csv", toCsv(state, EN ? "en" : "ko"), "text/csv;charset=utf-8");
    $("#report-status").textContent = t.savedCsv;
  });
  $("#print-report").addEventListener("click", () => window.print());
}

wire();
useSample("bad", false);
