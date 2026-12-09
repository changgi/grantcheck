#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Grantcheck 영문 사전을 만든다(키 = 화면에 보이는 한국어 그대로).

  python3 scripts/build_dict.py     → data/i18n-ko-en.json
"""
from __future__ import annotations

import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]

DICT = {
    "__title_en": "Grantcheck — can this subsidy be settled",
    "__meta": {
        "og:locale": "en_US",
        "og:title": "Can this subsidy be settled",
        "og:description": "Paste a subsidy ledger and Grantcheck checks the award decision, purpose and change approval, evidence, spending deadline, own share, interest and balance, the two-month settlement and identity — with the rows that are wrong. The ledger is never sent.",
        "twitter:title": "Grantcheck — can this subsidy be settled",
        "twitter:description": "Off-purpose use, evidence, deadlines and settlement on one screen. In the browser only.",
        "description": "Judge a subsidy ledger on the award decision, purpose and change approval, evidence, spending deadline, own share, interest and balance, the two-month settlement and identity, and see which projects are wrong. The ledger never leaves the browser.",
    },
    "__css": "",
    # ── 머리말 · 내비 ─────────────────────────────────────────────
    "Grantcheck 홈": "Grantcheck home",
    "보조금 집행·정산 점검": "Subsidy spending & settlement check",
    "주요 섹션": "Main sections",
    "대장": "Ledger",
    "판정": "Verdict",
    "사업": "Projects",
    "할 일": "To do",
    "보고서": "Report",
    "규칙": "Rules",
    "대장 넣기로 바로 가기": "Skip to the ledger input",
    # ── 히어로 ───────────────────────────────────────────────────
    "이 보조금은": "Can this subsidy",
    "정산될 수 있는가": "be settled",
    "보조금 집행·정산 대장을 그대로 넣으면 사업마다 여덟 신호 — 교부 결정, 용도와 변경 승인, 증빙, 집행기한, 자부담, 이자와 잔액, 정산 2개월, 기본 정보와 종료 — 를 견주어 어느 사업이 어긋났는지 가려냅니다. 어긋난 행 번호와 늦은 날수·초과 금액을 함께 적고, 고칠 순서를 남깁니다. 대장은 저장되지도 전송되지도 않습니다.": "Paste the subsidy ledger as it is: for each project Grantcheck compares eight signals — the award decision, the purpose and any change approval, the evidence, the spending deadline, the own share, interest and balance, the two-month settlement, and identity and closing — and shows which project is wrong. The row numbers, the days late and the excess amounts are written beside it, with an order to fix them. The ledger is neither stored nor sent.",
    "바로 판정하기": "Try the sample",
    "내 대장 넣기": "Try my own ledger",
    "판정 규칙": "Verdict rules",
    "판정 신호": "decision signals",
    "2개월": "2 months",
    "정산 기한": "settlement limit",
    "1억": "100M won",
    "검증 기준": "audit threshold",
    "전송": "sent",
    "표본 · 한빛공원관리공단 2026년 대장": "Sample · Hanbit Park Management Corporation, 2026 ledger",
    "12행 · 17열": "12 rows · 17 columns",
    "지적 19건": "19 findings",
    "여덟 신호 가운데 넷": "Four of the eight signals",
    "용도·변경": "Purpose & change",
    "증빙": "Evidence",
    "교부 결정": "Award",
    "집행": "Spent",
    "시설 보수": "Building repair",
    "초과 400만원": "4.0M over",
    "증빙 일부": "partial evidence",
    "마을 축제": "Village festival",
    "0원": "0 won",
    "목적 외": "off-purpose",
    "취약계층 난방": "Winter heating",
    "1억 4,200만원": "142M won",
    "검증 누락": "audit missing",
    "정산 적시": "settled on time",
    "자부담 이행": "own share met",
    "지적": "findings",
    "표본 보조금 대장 판정 요약": "Sample subsidy ledger verdict summary",
    # ── 01 대장 ──────────────────────────────────────────────────
    "01 — 대장": "01 — Ledger",
    "보조금 집행·정산 대장을 그대로 넣으세요": "Paste the subsidy ledger as it is",
    "머리글 한 줄과 사업마다 한 줄이면 됩니다. 쉼표와 탭을 모두 받고, 엑셀에서 복사한 표를 붙여넣어도 됩니다. 금액은 숫자로 적거나 “1억 2천만원”처럼 적어도 읽습니다. 증빙 칸에는 완비·일부·없음 또는 “12/14”처럼 적어 주세요. 대장은 브라우저 안에서만 읽습니다.": "One header line and one line per project is enough. Commas and tabs both work, and a table copied from a spreadsheet pastes as is. Amounts may be written as numbers or as “120 million won”. In the evidence column write complete, partial, none, or a count like “12/14”. The ledger is read in the browser only.",
    "보조금 집행·정산 대장": "Subsidy spending and settlement ledger",
    "대장 파일 고르기": "Choose a ledger file",
    "표본 — 손볼 곳이 많은 대장": "Sample — a ledger with many places to fix",
    "표본 — 요건을 갖춘 대장": "Sample — a ledger that meets the rules",
    "판정하기": "Judge",
    "비우기": "Clear",
    "머리글 예 — 사업번호, 보조사업명, 보조사업자, 교부일, 교부금액, 집행기한, 집행액, 최종집행일, 증빙, 용도, 변경, 이자, 잔액, 종료일, 정산서제출일, 정산검증, 자부담. 열 이름이 조금 달라도 알아보고, 없는 열은 건너뜁니다.": "Header example — project, programme, recipient, awarded, amount, spend by, spent, last payment, evidence, purpose, change, interest, balance, closed, settled, audit, own share. Column names may differ slightly; absent columns are skipped.",
    # ── 02 판정 ──────────────────────────────────────────────────
    "02 — 판정": "02 — Verdict",
    "이 대장은 집행·정산 요건을 갖췄나": "Does this ledger meet the spending and settlement rules",
    "점수는 여덟 신호의 합입니다. 점수와 별도로, 이 도구가 보지 못하는 것(증빙의 진위, 집행의 실제 내용, 보조금 통장의 이자 계산, 변경 승인의 적법성)을 늘 함께 적습니다.": "The score is the sum of eight signals. Apart from the score, the page always says what this check cannot know: whether the evidence is genuine, what the money actually bought, the interest calculation on the grant account, and the lawfulness of a change approval.",
    "보조금 집행·정산 정합 점수": "Subsidy spending and settlement score",
    "높음": "High",
    "보통": "Medium",
    "낮음": "Low",
    "여덟 신호": "Eight signals",
    "발견한 것": "What was found",
    "전체": "All",
    "심각도 필터": "Filter by severity",
    # ── 03 사업 ──────────────────────────────────────────────────
    "03 — 사업": "03 — Projects",
    "어느 사업부터 손볼까": "Which project to fix first",
    "막대 하나가 사업 하나이고, 길이는 그 행의 점수입니다. 점수가 낮은 행부터 고치면 대장 전체가 가장 빨리 올라갑니다. 90점 아래 행은 표시를 붙였습니다.": "One bar is one project and its length is that row's score. Fixing the lowest rows first raises the whole ledger fastest. Rows under 90 are marked.",
    "행별 점수": "Score by row",
    "90점 이상": "90 or above",
    "75–90점": "75–90",
    "75점 미만": "under 75",
    "행 평균": "row average",
    "가장 낮은 행": "lowest row",
    "90점 미만": "under 90",
    "용도·증빙·정산": "Purpose, evidence, settlement",
    "문제 유형 필터": "Filter by problem type",
    "용도": "Purpose",
    "정산": "Settlement",
    # ── 04 할 일 ─────────────────────────────────────────────────
    "04 — 할 일": "04 — To do",
    "이번에 고칠 세 가지": "Three things to fix now",
    "점수를 가장 많이 잃은 신호부터 정합니다. 고친 뒤 같은 대장을 다시 넣어 점수와 지적 행 수가 어떻게 움직이는지 남기세요.": "They start from the signal that lost the most. After fixing, put the same ledger in again and record how the score and the number of flagged rows move.",
    "확인 목록": "Checklist",
    # ── 05 보고서 ────────────────────────────────────────────────
    "05 — 보고서": "05 — Report",
    "숫자에 조건을 붙여": "Put the conditions next to the numbers",
    "문장마다 그 숫자가 나온 조건(행 수, 금액 합계, 적용한 규칙과 그 근거)을 함께 적습니다. 이 보고서는 결산이나 감사를 대신하지 않고, 자체 점검 회의에 올릴 근거만 남깁니다.": "Every sentence carries the conditions that produced the number — row count, total amount, the rules applied and their source. This report does not replace closing or an audit; it leaves the evidence to bring to a self-check meeting.",
    "문장 복사": "Copy sentences",
    "Markdown 저장": "Save Markdown",
    "CSV 저장": "Save CSV",
    "인쇄 · PDF": "Print · PDF",
    # ── 06 규칙 ──────────────────────────────────────────────────
    "06 — 규칙": "06 — Rules",
    "무엇을 세고, 무엇은 세지 않는가": "What is counted, and what is not",
    "보조금은 다른 용도에 쓸 수 없다": "A subsidy cannot be used for another purpose",
    "보조사업자는 법령과 교부 결정의 내용에 따라 선량한 관리자의 주의로 사업을 수행해야 하고, 보조금을 다른 용도에 사용하면 5년 이하 징역 또는 5천만원 이하 벌금에 처해집니다. 사업 내용이나 사업비를 바꿀 때는 교부 결정의 변경을 받아야 하므로, 변경이 적혀 있는데 승인이 없으면 높음으로 셉니다. 이 도구는 대장에 적힌 용도와 변경 여부만 읽고, 집행의 실제 내용이나 증빙의 진위는 알 수 없습니다.": "A recipient must carry out the work with the care of a good manager, under the law and the award decision, and using a subsidy for another purpose carries up to five years in prison or a 50M won fine. Changing the work or its budget requires an amended award decision, so a recorded change without approval counts as high. This tool reads only the purpose and the change note in the ledger; it cannot know what the money actually bought or whether the evidence is genuine.",
    "실적 보고는 2개월, 1억 이상은 검증": "Settle within two months; verify above 100M won",
    "보조사업을 완료했거나 폐지 승인을 받았거나 회계연도가 끝났을 때는 정산보고서를 붙여 실적을 보고해야 하며, 기한은 그 사유가 생긴 날부터 2개월(지방자치단체는 3개월)입니다. 이 도구는 2개월을 기준으로 셉니다. 보조금 총액이 1억원 이상이면 감사인에게 정산보고서의 적정성 검증을 받아야 하고, 늦게 내면 다음 보조금에서 최대 50%까지 삭감될 수 있습니다.": "When the work is finished, its abolition is approved or the financial year ends, the recipient must report with a settlement statement, within two months of that event (three months for local governments). This tool counts two months. Above 100M won in total, an auditor must verify the settlement, and a late filing can cut the next grant by up to 50%.",
    "대장은 남지 않는다": "The ledger does not stay",
    "붙여넣은 대장은 브라우저 안에서만 읽고, 판정이 끝나면 아무것도 저장하지 않습니다. 내려받는 보고서·CSV는 사용자가 직접 저장할 때만 만들어집니다. 표본은 모두 가상 기관과 가상 보조사업자의 가상 사업이며, 실제 사업자나 금액과 관계가 없습니다.": "A pasted ledger is read in the browser only, and nothing is kept once the check ends. The report and CSV are created only when you save them. Every sample is an invented project of an invented institution and an invented recipient, unrelated to any real party or amount.",
    "이 도구는 대장에 적힌 값만 봅니다. 증빙의 진위, 집행의 실제 내용, 보조금 통장의 이자 계산, 변경 승인의 적법성, 중요재산의 처분 승인은 확인하지 못합니다. 지방자치단체의 보조금은 지방재정법과 지방보조금 관리기준이 우선하고, 기관의 지침이 이 기준과 다르면 기관 지침을 먼저 따르세요. 이 페이지는 법률 자문이 아닙니다.": "This tool sees only the values written in the ledger. It cannot confirm the authenticity of evidence, what the money actually bought, the interest calculation on the grant account, the lawfulness of a change approval, or approval to dispose of significant property. For local government subsidies the Local Finance Act and local subsidy standards come first, and where an institution's own guidance differs, follow the institution first. This page is not legal advice.",
    # ── 바닥글 ───────────────────────────────────────────────────
    "보조금 집행·정산 대장에서 교부 결정, 용도와 변경, 증빙, 집행기한, 자부담, 이자와 잔액, 정산 2개월, 기본·종료를 여덟 신호로 판정하고 어긋난 사업을 짚는 정적 페이지입니다. 대장을 저장하거나 어디로 보내지 않습니다.": "A static page that judges a subsidy ledger on the award decision, purpose and change, evidence, spending deadline, own share, interest and balance, the two-month settlement and identity, and points at the projects that are wrong. It neither stores the ledger nor sends it anywhere.",
    "바닥글 링크": "Footer links",
    "GitHub 저장소": "GitHub repository",
    "사용 안내": "User guide",
    "MIT 라이선스": "MIT licence",
    "판정 기준": "Verdict rules",
    "만든 사람": "Made by",
    "© 2026 송창기 · MIT License · 개인정보 처리 없음(no server)": "© 2026 Song Chang-gi · MIT License · no personal data (no server)",
    "버전": "Version",
    "· 외부 CDN 0 · 정적 페이지": "· no external CDN · static page",
    "이 도구는 브라우저에서 대장을 셉니다. JavaScript를 켜 주세요.": "This tool counts the ledger in your browser. Please turn on JavaScript.",
}


def main() -> None:
    (ROOT / "data" / "i18n-ko-en.json").write_text(
        json.dumps(DICT, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    keys = [k for k in DICT if not k.startswith("__")]
    print(f"{len(keys)} keys written")


if __name__ == "__main__":
    main()
