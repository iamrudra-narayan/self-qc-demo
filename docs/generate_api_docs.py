"""Generate clean, simple FastAPI + PostgreSQL API Documentation Excel workbook."""

from __future__ import annotations

import json
import math
from pathlib import Path
import openpyxl
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

from api_specs_admin import ADMIN_PORTAL_APIS
from api_specs_common_and_user import (
    COMMON_AUTH_APIS,
    DROPDOWN_LOOKUP_APIS,
    USER_PORTAL_APIS,
)

OUTPUT_PATH = Path(__file__).parent / "Self_Demo_API_Documentation.xlsx"

# Minimal, clean neutral styling
HEADER_BG = "E5E7EB"
SECTION_BG = "F3F4F6"
BORDER_COLOR = "D1D5DB"
TEXT_COLOR = "111827"

THIN_SIDE = Side(style="thin", color=BORDER_COLOR)
CELL_BORDER = Border(left=THIN_SIDE, right=THIN_SIDE, top=THIN_SIDE, bottom=THIN_SIDE)

COLUMNS = [
    ("Module", 24),
    ("API Name", 30),
    ("HTTP Method", 13),
    ("Endpoint Path", 42),
    ("Auth / Role", 24),
    ("Path / Query Params", 34),
    ("Request Body Schema (JSON)", 44),
    ("Success Response (JSON)", 50),
    ("Error Responses", 34),
    ("Notes / Business Rules", 42),
]

SHEET_CONFIGS = [
    ("Common & Auth APIs", COMMON_AUTH_APIS),
    ("Dropdown & Lookup APIs", DROPDOWN_LOOKUP_APIS),
    ("Admin Portal APIs", ADMIN_PORTAL_APIS),
    ("User Portal APIs", USER_PORTAL_APIS),
]


def estimate_row_height(values: list[str], col_widths: list[int]) -> float:
    """Estimate wrapped row height in points so multi-line JSON is readable."""
    max_lines = 1
    for val, width in zip(values, col_widths):
        if not val:
            continue
        effective_chars = max(10, width - 3)
        lines = 0
        for raw_line in str(val).splitlines():
            lines += max(1, math.ceil(len(raw_line) / effective_chars))
        if lines > max_lines:
            max_lines = lines
    return max(22.0, min(409.0, max_lines * 14.0 + 8.0))


def populate_api_sheet(wb: Workbook, title: str, apis: list[dict]) -> None:
    ws = wb.create_sheet(title=title)
    ws.views.sheetView[0].showGridLines = True

    header_fill = PatternFill("solid", fgColor=HEADER_BG)
    header_font = Font(name="Calibri", size=10.5, bold=True, color=TEXT_COLOR)
    font_regular = Font(name="Calibri", size=10, color=TEXT_COLOR)
    font_bold = Font(name="Calibri", size=10, bold=True, color=TEXT_COLOR)
    font_mono = Font(name="Consolas", size=9.5, color=TEXT_COLOR)

    ws.row_dimensions[1].height = 26
    col_widths = [w for _, w in COLUMNS]
    for col_idx, (col_name, col_width) in enumerate(COLUMNS, start=1):
        cell = ws.cell(row=1, column=col_idx, value=col_name)
        cell.fill = header_fill
        cell.font = header_font
        cell.border = CELL_BORDER
        cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
        ws.column_dimensions[get_column_letter(col_idx)].width = col_width

    for idx, api in enumerate(apis, start=2):
        row_values = [
            api["module"],
            api["name"],
            api["method"],
            api["path"],
            api["auth"],
            api["params"],
            api["request"],
            api["response"],
            api["errors"],
            api["notes"],
        ]
        ws.row_dimensions[idx].height = estimate_row_height(row_values, col_widths)

        for col_idx, val in enumerate(row_values, start=1):
            cell = ws.cell(row=idx, column=col_idx, value=val)
            cell.border = CELL_BORDER
            cell.alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)

            if col_idx == 2:  # API Name
                cell.font = font_bold
            elif col_idx == 3:  # HTTP Method
                cell.font = Font(name="Consolas", size=10, bold=True, color=TEXT_COLOR)
                cell.alignment = Alignment(horizontal="center", vertical="top")
            elif col_idx in (4, 7, 8):  # Path, Request JSON, Response JSON
                cell.font = font_mono
            else:
                cell.font = font_regular

    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(COLUMNS))}{len(apis) + 1}"


def build_summary_sheet(wb: Workbook) -> None:
    ws = wb.active
    ws.title = "Summary"
    ws.views.sheetView[0].showGridLines = True

    col_widths = [28, 36, 12, 12, 12, 12, 12, 14]
    for i, w in enumerate(col_widths, start=1):
        ws.column_dimensions[get_column_letter(i)].width = w

    header_fill = PatternFill("solid", fgColor=HEADER_BG)
    section_fill = PatternFill("solid", fgColor=SECTION_BG)
    bold_font = Font(name="Calibri", size=10.5, bold=True, color=TEXT_COLOR)
    regular_font = Font(name="Calibri", size=10, color=TEXT_COLOR)
    mono_font = Font(name="Consolas", size=9.5, color=TEXT_COLOR)

    # Title
    ws.merge_cells("A1:H1")
    ws["A1"] = "Self-Demo Portal — FastAPI + PostgreSQL REST API Documentation"
    ws["A1"].font = Font(name="Calibri", size=14, bold=True, color=TEXT_COLOR)
    ws["A1"].alignment = Alignment(horizontal="left", vertical="center")
    ws.row_dimensions[1].height = 28

    # Section 1: Standard Conventions & Response Formats
    ws.merge_cells("A3:H3")
    ws["A3"] = "1. Standard API Conventions & Response Envelope"
    ws["A3"].fill = header_fill
    ws["A3"].font = bold_font
    ws["A3"].alignment = Alignment(horizontal="left", vertical="center")
    ws.row_dimensions[3].height = 24

    conventions = [
        ("Stack", "FastAPI (Pydantic v2) + PostgreSQL + Celery + S3/MinIO"),
        ("Base URL", "/api/v1"),
        ("Auth Header", "Authorization: Bearer <access_token> (15m access + 7d refresh token)"),
        ("GET By ID Response", '{ "status": 200, "message": "...", "data": { ... } }'),
        ("GET All Response", '{ "status": 200, "message": "...", "data": [ ... ], "pagination": { ... } }'),
        ("POST / PUT / PATCH / DELETE", '{ "status": 200/201, "message": "...", "data": { ... } (optional) }'),
        ("Error Response", '{ "status": 4xx/5xx, "message": "...", "error_code": "..." }'),
        ("Date Filter Params", "date_preset (ALL | TODAY | THIS_WEEK | THIS_MONTH | CUSTOM), from_date, to_date"),
        ("CSV Exports", "Handled on Frontend (no backend export APIs needed)"),
    ]
    for offset, (label, desc) in enumerate(conventions, start=4):
        ws.row_dimensions[offset].height = 20
        c1 = ws.cell(row=offset, column=1, value=label)
        c1.font = bold_font
        c1.border = CELL_BORDER
        c1.alignment = Alignment(horizontal="left", vertical="center")

        ws.merge_cells(start_row=offset, start_column=2, end_row=offset, end_column=8)
        for col in range(2, 9):
            ws.cell(row=offset, column=col).border = CELL_BORDER
        c2 = ws.cell(row=offset, column=2, value=desc)
        c2.font = mono_font if "{" in desc or desc.startswith("/") else regular_font
        c2.alignment = Alignment(horizontal="left", vertical="center")

    # Section 2: Portal Summary
    sec2 = 14
    ws.merge_cells(start_row=sec2, start_column=1, end_row=sec2, end_column=8)
    ws.cell(row=sec2, column=1, value="2. Portal-Wise API Count Summary").fill = header_fill
    ws.cell(row=sec2, column=1).font = bold_font
    ws.row_dimensions[sec2].height = 24

    hdr_row = sec2 + 1
    ws.row_dimensions[hdr_row].height = 22
    for col_idx, h in enumerate(["Sheet Name", "Scope", "GET", "POST", "PUT", "PATCH", "DELETE", "Total"], start=1):
        c = ws.cell(row=hdr_row, column=col_idx, value=h)
        c.fill = section_fill
        c.font = bold_font
        c.border = CELL_BORDER
        c.alignment = Alignment(horizontal="center" if col_idx >= 3 else "left", vertical="center")

    sheet_meta = [
        ("Common & Auth APIs", "Signup, Email Verification, Login, OTP, Refresh"),
        ("Dropdown & Lookup APIs", "CAD Fetchers, Categories, Domains, Projects, Enums"),
        ("Admin Portal APIs", "Dashboard, Users, Domains, Settings, Projects, Runs, Logs"),
        ("User Portal APIs", "Dashboard, Projects, Checklists, Run QC, Results, Profile"),
    ]
    start_row = hdr_row + 1
    for i, (sheet_name, desc) in enumerate(sheet_meta):
        r = start_row + i
        ws.row_dimensions[r].height = 20
        quoted = f"'{sheet_name}'"
        vals = [
            sheet_name,
            desc,
            f'=COUNTIF({quoted}!$C$2:$C$200,"GET")',
            f'=COUNTIF({quoted}!$C$2:$C$200,"POST")',
            f'=COUNTIF({quoted}!$C$2:$C$200,"PUT")',
            f'=COUNTIF({quoted}!$C$2:$C$200,"PATCH")',
            f'=COUNTIF({quoted}!$C$2:$C$200,"DELETE")',
            f"=SUM(C{r}:G{r})",
        ]
        for col_idx, val in enumerate(vals, start=1):
            c = ws.cell(row=r, column=col_idx, value=val)
            c.border = CELL_BORDER
            c.font = bold_font if col_idx in (1, 8) else regular_font
            c.alignment = Alignment(horizontal="center" if col_idx >= 3 else "left", vertical="center")

    tot_row = start_row + len(sheet_meta)
    ws.row_dimensions[tot_row].height = 22
    ws.cell(row=tot_row, column=1, value="Grand Total").font = bold_font
    ws.cell(row=tot_row, column=2, value="All Portals").font = regular_font
    for col_idx in range(1, 9):
        c = ws.cell(row=tot_row, column=col_idx)
        c.fill = section_fill
        c.border = CELL_BORDER
        if col_idx >= 3:
            ltr = get_column_letter(col_idx)
            c.value = f"=SUM({ltr}{start_row}:{ltr}{tot_row - 1})"
            c.font = bold_font
            c.alignment = Alignment(horizontal="center", vertical="center")

    # Section 3: Module-Wise Breakdown
    sec3 = tot_row + 2
    ws.merge_cells(start_row=sec3, start_column=1, end_row=sec3, end_column=8)
    ws.cell(row=sec3, column=1, value="3. Module-Wise API Breakdown").fill = header_fill
    ws.cell(row=sec3, column=1).font = bold_font
    ws.row_dimensions[sec3].height = 24

    m_hdr = sec3 + 1
    ws.row_dimensions[m_hdr].height = 22
    for col_idx, h in enumerate(["Sheet", "Module", "GET", "POST", "PUT", "PATCH", "DELETE", "Total"], start=1):
        c = ws.cell(row=m_hdr, column=col_idx, value=h)
        c.fill = section_fill
        c.font = bold_font
        c.border = CELL_BORDER
        c.alignment = Alignment(horizontal="center" if col_idx >= 3 else "left", vertical="center")

    module_rows: list[tuple[str, str]] = []
    for sheet_name, apis in SHEET_CONFIGS:
        seen = []
        for a in apis:
            if a["module"] not in seen:
                seen.append(a["module"])
        for mod in seen:
            module_rows.append((sheet_name, mod))

    m_start = m_hdr + 1
    for i, (sheet_name, mod_name) in enumerate(module_rows):
        r = m_start + i
        ws.row_dimensions[r].height = 20
        quoted = f"'{sheet_name}'"
        vals = [
            sheet_name,
            mod_name,
            f'=COUNTIFS({quoted}!$A$2:$A$200,B{r},{quoted}!$C$2:$C$200,"GET")',
            f'=COUNTIFS({quoted}!$A$2:$A$200,B{r},{quoted}!$C$2:$C$200,"POST")',
            f'=COUNTIFS({quoted}!$A$2:$A$200,B{r},{quoted}!$C$2:$C$200,"PUT")',
            f'=COUNTIFS({quoted}!$A$2:$A$200,B{r},{quoted}!$C$2:$C$200,"PATCH")',
            f'=COUNTIFS({quoted}!$A$2:$A$200,B{r},{quoted}!$C$2:$C$200,"DELETE")',
            f"=SUM(C{r}:G{r})",
        ]
        for col_idx, val in enumerate(vals, start=1):
            c = ws.cell(row=r, column=col_idx, value=val)
            c.border = CELL_BORDER
            c.font = bold_font if col_idx in (2, 8) else regular_font
            c.alignment = Alignment(horizontal="center" if col_idx >= 3 else "left", vertical="center")

    m_tot = m_start + len(module_rows)
    ws.row_dimensions[m_tot].height = 22
    ws.cell(row=m_tot, column=1, value="Total Modules").font = bold_font
    ws.cell(row=m_tot, column=2, value=f"=COUNTA(B{m_start}:B{m_tot - 1})").font = bold_font
    for col_idx in range(1, 9):
        c = ws.cell(row=m_tot, column=col_idx)
        c.fill = section_fill
        c.border = CELL_BORDER
        if col_idx >= 3:
            ltr = get_column_letter(col_idx)
            c.value = f"=SUM({ltr}{m_start}:{ltr}{m_tot - 1})"
            c.font = bold_font
            c.alignment = Alignment(horizontal="center", vertical="center")


def verify_workbook(path: Path) -> None:
    wb = openpyxl.load_workbook(path, data_only=False)
    print("Sheets:", wb.sheetnames)
    total = 0
    for name in wb.sheetnames[1:]:
        ws = wb[name]
        rows = ws.max_row - 1
        total += rows
        methods = [ws.cell(r, 3).value for r in range(2, ws.max_row + 1)]
        for r in range(2, ws.max_row + 1):
            req = ws.cell(r, 7).value
            if req and req.startswith("{"):
                json.loads(req)
            resp = ws.cell(r, 8).value
            parsed = json.loads(resp)
            assert "status" in parsed and "message" in parsed, f"Missing status/message in {name} row {r}"
        counts = {m: methods.count(m) for m in sorted(set(methods))}
        print(f"  {name}: {rows} APIs | Methods: {counts}")
    print(f"Total APIs verified: {total} | Every response validated with status + message envelope.")


def main() -> None:
    wb = Workbook()
    build_summary_sheet(wb)
    for title, apis in SHEET_CONFIGS:
        populate_api_sheet(wb, title, apis)

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    wb.save(OUTPUT_PATH)
    print(f"Generated {OUTPUT_PATH}")
    verify_workbook(OUTPUT_PATH)


if __name__ == "__main__":
    main()
