"""Generate formatted FastAPI + PostgreSQL API Documentation Excel workbook."""

from __future__ import annotations

import math
from pathlib import Path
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

# Palette (clean slate / navy theme)
NAVY_DARK = "0F172A"
NAVY_MID = "1E293B"
SLATE_SUB = "334155"
ACCENT_BLUE = "0F4C81"
BG_ZEBRA = "F8FAFC"
BG_SOFT = "EFF6FF"
BORDER_COLOR = "CBD5E1"
INK = "0F172A"
INK_MUTED = "475569"

METHOD_STYLES = {
    "GET": ("DCFCE7", "166534"),     # soft green / dark green
    "POST": ("DBEAFE", "1D4ED8"),    # soft blue / dark blue
    "PUT": ("FEF3C7", "B45309"),     # soft amber / dark amber
    "PATCH": ("F3E8FF", "7E22CE"),   # soft purple / dark purple
    "DELETE": ("FEE2E2", "B91C1C"),  # soft red / dark red
}

THIN_SIDE = Side(style="thin", color=BORDER_COLOR)
CELL_BORDER = Border(left=THIN_SIDE, right=THIN_SIDE, top=THIN_SIDE, bottom=THIN_SIDE)
HEADER_BORDER = Border(
    left=Side(style="thin", color=SLATE_SUB),
    right=Side(style="thin", color=SLATE_SUB),
    top=Side(style="thin", color=SLATE_SUB),
    bottom=Side(style="medium", color=ACCENT_BLUE),
)

COLUMNS = [
    ("API ID", 11),
    ("Portal / Group", 15),
    ("Module", 24),
    ("API Name", 30),
    ("HTTP Method", 13),
    ("Endpoint Path", 42),
    ("Auth / Role", 24),
    ("Path / Query Params", 34),
    ("Request Body Schema (JSON)", 44),
    ("Success Response (Status + JSON)", 48),
    ("Error Responses", 34),
    ("UI Screen / Action", 34),
    ("Notes / Business Rules", 42),
]

SHEET_CONFIGS = [
    ("Common & Auth APIs", COMMON_AUTH_APIS, "0F4C81"),
    ("Dropdown & Lookup APIs", DROPDOWN_LOOKUP_APIS, "0D9488"),
    ("Admin Portal APIs", ADMIN_PORTAL_APIS, "7C3AED"),
    ("User Portal APIs", USER_PORTAL_APIS, "2563EB"),
]


def estimate_row_height(values: list[str], col_widths: list[int]) -> float:
    """Estimate wrapped row height in points so multi-line JSON never clips."""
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
    return max(24.0, min(409.0, max_lines * 14.5 + 10.0))


def populate_api_sheet(wb: Workbook, title: str, apis: list[dict], tab_color: str) -> None:
    ws = wb.create_sheet(title=title)
    ws.sheet_properties.tabColor = tab_color
    ws.views.sheetView[0].showGridLines = True

    header_fill = PatternFill("solid", fgColor=NAVY_DARK)
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    zebra_fill = PatternFill("solid", fgColor=BG_ZEBRA)
    white_fill = PatternFill("solid", fgColor="FFFFFF")

    font_regular = Font(name="Calibri", size=10, color=INK)
    font_bold = Font(name="Calibri", size=10, bold=True, color=INK)
    font_mono = Font(name="Consolas", size=9.5, color=INK)
    font_muted = Font(name="Calibri", size=10, color=INK_MUTED)

    # Header row
    ws.row_dimensions[1].height = 30
    col_widths = [w for _, w in COLUMNS]
    for col_idx, (col_name, col_width) in enumerate(COLUMNS, start=1):
        cell = ws.cell(row=1, column=col_idx, value=col_name)
        cell.fill = header_fill
        cell.font = header_font
        cell.border = HEADER_BORDER
        cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
        ws.column_dimensions[get_column_letter(col_idx)].width = col_width

    # Data rows
    for idx, api in enumerate(apis, start=2):
        row_values = [
            api["id"],
            api["portal"],
            api["module"],
            api["name"],
            api["method"],
            api["path"],
            api["auth"],
            api["params"],
            api["request"],
            api["response"],
            api["errors"],
            api["ui"],
            api["notes"],
        ]
        fill = zebra_fill if idx % 2 == 1 else white_fill
        ws.row_dimensions[idx].height = estimate_row_height(row_values, col_widths)

        for col_idx, val in enumerate(row_values, start=1):
            cell = ws.cell(row=idx, column=col_idx, value=val)
            cell.border = CELL_BORDER
            cell.fill = fill
            cell.alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)

            if col_idx == 1:  # API ID
                cell.font = Font(name="Consolas", size=10, bold=True, color=ACCENT_BLUE)
                cell.alignment = Alignment(horizontal="center", vertical="top")
            elif col_idx in (3, 4):  # Module, API Name
                cell.font = font_bold if col_idx == 4 else font_regular
            elif col_idx == 5:  # HTTP Method badge
                bg, fg = METHOD_STYLES.get(val, ("E2E8F0", INK))
                cell.fill = PatternFill("solid", fgColor=bg)
                cell.font = Font(name="Consolas", size=10, bold=True, color=fg)
                cell.alignment = Alignment(horizontal="center", vertical="top")
            elif col_idx in (6, 9, 10):  # Path, Request JSON, Response JSON
                cell.font = font_mono
            elif col_idx in (7, 12):  # Auth, UI Screen
                cell.font = font_muted
            else:
                cell.font = font_regular

    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(COLUMNS))}{len(apis) + 1}"
    ws.page_setup.orientation = ws.ORIENTATION_LANDSCAPE
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0


def build_summary_sheet(wb: Workbook) -> None:
    ws = wb.active
    ws.title = "Summary"
    ws.sheet_properties.tabColor = NAVY_DARK
    ws.views.sheetView[0].showGridLines = True

    col_widths = [28, 34, 14, 14, 14, 14, 14, 14]
    for i, w in enumerate(col_widths, start=1):
        ws.column_dimensions[get_column_letter(i)].width = w

    title_fill = PatternFill("solid", fgColor=NAVY_DARK)
    section_fill = PatternFill("solid", fgColor=NAVY_MID)
    sub_fill = PatternFill("solid", fgColor=BG_SOFT)
    total_fill = PatternFill("solid", fgColor="E2E8F0")
    zebra_fill = PatternFill("solid", fgColor=BG_ZEBRA)

    # Banner
    ws.merge_cells("A1:H1")
    ws["A1"] = "Self-Demo Portal — FastAPI + PostgreSQL REST API Documentation"
    ws["A1"].fill = title_fill
    ws["A1"].font = Font(name="Calibri", size=16, bold=True, color="FFFFFF")
    ws["A1"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[1].height = 38

    ws.merge_cells("A2:H2")
    ws["A2"] = "Complete module-wise API specification mapped 1-to-1 to the Self-Demo UI (Common & Auth, Dropdowns, Admin Portal, User Portal)"
    ws["A2"].fill = sub_fill
    ws["A2"].font = Font(name="Calibri", size=10.5, italic=True, color=ACCENT_BLUE)
    ws["A2"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[2].height = 24

    # Section 1: Global API Conventions
    ws.merge_cells("A4:H4")
    ws["A4"] = "1. Global Backend & API Conventions"
    ws["A4"].fill = section_fill
    ws["A4"].font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    ws["A4"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[4].height = 26

    conventions = [
        ("Backend Stack", "FastAPI (Python 3.11+, Pydantic v2) + PostgreSQL + Celery (Async QC Worker) + S3 / MinIO (PDF Storage)"),
        ("Base URL", "/api/v1"),
        ("Authentication", "JWT Bearer Token -> Authorization: Bearer <access_token> (15 min access token, 7 day rotating refresh token)"),
        ("Account Activation Flow", "Self-activation via SHA-256 hashed email verification link (PENDING_EMAIL -> ACTIVE)"),
        ("Standard Pagination", "Query: page (default=1), page_size (default=10, max=100) | Response: { items, total, page, page_size, total_pages }"),
        ("Standard Date Filter", "Query: date_preset (ALL | TODAY | THIS_WEEK | THIS_MONTH | CUSTOM), from_date (YYYY-MM-DD), to_date (YYYY-MM-DD)"),
        ("Standard Error Envelope", "{ \"detail\": \"Human-readable message\", \"error_code\": \"MACHINE_CODE\", \"field_errors\": { ... } }"),
    ]
    for offset, (label, desc) in enumerate(conventions, start=5):
        ws.row_dimensions[offset].height = 22
        row_fill = zebra_fill if offset % 2 == 1 else PatternFill("solid", fgColor="FFFFFF")
        c1 = ws.cell(row=offset, column=1, value=label)
        c1.font = Font(name="Calibri", size=10, bold=True, color=INK)
        c1.fill = row_fill
        c1.border = CELL_BORDER
        c1.alignment = Alignment(horizontal="left", vertical="center")

        ws.merge_cells(start_row=offset, start_column=2, end_row=offset, end_column=8)
        for c in range(2, 9):
            cell = ws.cell(row=offset, column=c)
            cell.border = CELL_BORDER
            cell.fill = row_fill
        c2 = ws.cell(row=offset, column=2, value=desc)
        c2.font = Font(name="Consolas" if label in ("Base URL", "Standard Error Envelope") else "Calibri", size=10, color=INK)
        c2.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)

    # Section 2: Sheet-wise & HTTP Method Summary (Formula-driven)
    sec2_row = 13
    ws.merge_cells(start_row=sec2_row, start_column=1, end_row=sec2_row, end_column=8)
    ws.cell(row=sec2_row, column=1, value="2. Portal / Group API Count & HTTP Method Breakdown (Formula-Driven)")
    ws.cell(row=sec2_row, column=1).fill = section_fill
    ws.cell(row=sec2_row, column=1).font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    ws.cell(row=sec2_row, column=1).alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[sec2_row].height = 26

    headers = ["Sheet Name", "Scope", "GET", "POST", "PUT", "PATCH", "DELETE", "Total APIs"]
    hdr_row = sec2_row + 1
    ws.row_dimensions[hdr_row].height = 24
    for col_idx, h in enumerate(headers, start=1):
        c = ws.cell(row=hdr_row, column=col_idx, value=h)
        c.fill = sub_fill
        c.font = Font(name="Calibri", size=10, bold=True, color=ACCENT_BLUE)
        c.border = CELL_BORDER
        c.alignment = Alignment(horizontal="center" if col_idx >= 3 else "left", vertical="center")

    sheet_meta = [
        ("Common & Auth APIs", "Signup, Email Verification, Login, OTP, Refresh"),
        ("Dropdown & Lookup APIs", "CAD Fetchers, Categories, Domains, Projects, Enums"),
        ("Admin Portal APIs", "Dashboard, Users, Domains, Settings, Projects, Runs, Logs"),
        ("User Portal APIs", "Dashboard, Projects, Checklists, Run QC, Results, Profile"),
    ]
    start_data_row = hdr_row + 1
    for i, (sheet_name, scope_desc) in enumerate(sheet_meta):
        r = start_data_row + i
        ws.row_dimensions[r].height = 22
        quoted = f"'{sheet_name}'"
        row_cells = [
            sheet_name,
            scope_desc,
            f'=COUNTIF({quoted}!$E$2:$E$200,"GET")',
            f'=COUNTIF({quoted}!$E$2:$E$200,"POST")',
            f'=COUNTIF({quoted}!$E$2:$E$200,"PUT")',
            f'=COUNTIF({quoted}!$E$2:$E$200,"PATCH")',
            f'=COUNTIF({quoted}!$E$2:$E$200,"DELETE")',
            f"=SUM(C{r}:G{r})",
        ]
        fill = zebra_fill if i % 2 == 1 else PatternFill("solid", fgColor="FFFFFF")
        for col_idx, val in enumerate(row_cells, start=1):
            cell = ws.cell(row=r, column=col_idx, value=val)
            cell.border = CELL_BORDER
            cell.fill = fill
            cell.font = Font(name="Calibri", size=10, bold=(col_idx in (1, 8)), color=INK)
            cell.alignment = Alignment(horizontal="center" if col_idx >= 3 else "left", vertical="center")

    total_row = start_data_row + len(sheet_meta)
    ws.row_dimensions[total_row].height = 24
    ws.cell(row=total_row, column=1, value="Grand Total").font = Font(name="Calibri", size=10.5, bold=True, color=INK)
    ws.cell(row=total_row, column=2, value="All Portals Combined").font = Font(name="Calibri", size=10, italic=True, color=INK_MUTED)
    for col_idx in range(1, 9):
        c = ws.cell(row=total_row, column=col_idx)
        c.fill = total_fill
        c.border = CELL_BORDER
        if col_idx >= 3:
            col_ltr = get_column_letter(col_idx)
            c.value = f"=SUM({col_ltr}{start_data_row}:{col_ltr}{total_row - 1})"
            c.font = Font(name="Calibri", size=10.5, bold=True, color=ACCENT_BLUE if col_idx == 8 else INK)
            c.alignment = Alignment(horizontal="center", vertical="center")

    # Section 3: Module-wise Breakdown (Formula-driven)
    sec3_row = total_row + 2
    ws.merge_cells(start_row=sec3_row, start_column=1, end_row=sec3_row, end_column=8)
    ws.cell(row=sec3_row, column=1, value="3. Module-Wise API Breakdown")
    ws.cell(row=sec3_row, column=1).fill = section_fill
    ws.cell(row=sec3_row, column=1).font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    ws.cell(row=sec3_row, column=1).alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[sec3_row].height = 26

    m_hdr_row = sec3_row + 1
    ws.row_dimensions[m_hdr_row].height = 24
    m_headers = ["Portal / Sheet", "Module", "GET", "POST", "PUT", "PATCH", "DELETE", "Module Total"]
    for col_idx, h in enumerate(m_headers, start=1):
        c = ws.cell(row=m_hdr_row, column=col_idx, value=h)
        c.fill = sub_fill
        c.font = Font(name="Calibri", size=10, bold=True, color=ACCENT_BLUE)
        c.border = CELL_BORDER
        c.alignment = Alignment(horizontal="center" if col_idx >= 3 else "left", vertical="center")

    module_rows: list[tuple[str, str]] = []
    for sheet_name, apis, _ in SHEET_CONFIGS:
        seen = []
        for a in apis:
            if a["module"] not in seen:
                seen.append(a["module"])
        for mod in seen:
            module_rows.append((sheet_name, mod))

    m_start = m_hdr_row + 1
    for i, (sheet_name, mod_name) in enumerate(module_rows):
        r = m_start + i
        ws.row_dimensions[r].height = 21
        quoted = f"'{sheet_name}'"
        fill = zebra_fill if i % 2 == 1 else PatternFill("solid", fgColor="FFFFFF")
        vals = [
            sheet_name,
            mod_name,
            f'=COUNTIFS({quoted}!$C$2:$C$200,B{r},{quoted}!$E$2:$E$200,"GET")',
            f'=COUNTIFS({quoted}!$C$2:$C$200,B{r},{quoted}!$E$2:$E$200,"POST")',
            f'=COUNTIFS({quoted}!$C$2:$C$200,B{r},{quoted}!$E$2:$E$200,"PUT")',
            f'=COUNTIFS({quoted}!$C$2:$C$200,B{r},{quoted}!$E$2:$E$200,"PATCH")',
            f'=COUNTIFS({quoted}!$C$2:$C$200,B{r},{quoted}!$E$2:$E$200,"DELETE")',
            f"=SUM(C{r}:G{r})",
        ]
        for col_idx, val in enumerate(vals, start=1):
            c = ws.cell(row=r, column=col_idx, value=val)
            c.border = CELL_BORDER
            c.fill = fill
            c.font = Font(name="Calibri", size=10, bold=(col_idx in (2, 8)), color=INK)
            c.alignment = Alignment(horizontal="center" if col_idx >= 3 else "left", vertical="center")

    m_total = m_start + len(module_rows)
    ws.row_dimensions[m_total].height = 24
    ws.cell(row=m_total, column=1, value="Total Modules").font = Font(name="Calibri", size=10.5, bold=True, color=INK)
    ws.cell(row=m_total, column=2, value=f"=COUNTA(B{m_start}:B{m_total - 1})").font = Font(name="Calibri", size=10.5, bold=True, color=INK)
    for col_idx in range(1, 9):
        c = ws.cell(row=m_total, column=col_idx)
        c.fill = total_fill
        c.border = CELL_BORDER
        if col_idx >= 3:
            col_ltr = get_column_letter(col_idx)
            c.value = f"=SUM({col_ltr}{m_start}:{col_ltr}{m_total - 1})"
            c.font = Font(name="Calibri", size=10.5, bold=True, color=ACCENT_BLUE if col_idx == 8 else INK)
            c.alignment = Alignment(horizontal="center", vertical="center")

    ws.freeze_panes = "A4"


def verify_workbook(path: Path) -> None:
    import json
    import openpyxl

    wb = openpyxl.load_workbook(path, data_only=False)
    print("Sheets:", wb.sheetnames)
    total = 0
    for name in wb.sheetnames[1:]:
        ws = wb[name]
        rows = ws.max_row - 1
        total += rows
        ids = [ws.cell(r, 1).value for r in range(2, ws.max_row + 1)]
        methods = [ws.cell(r, 5).value for r in range(2, ws.max_row + 1)]
        assert len(ids) == len(set(ids)), f"Duplicate IDs in {name}"
        for r in range(2, ws.max_row + 1):
            req = ws.cell(r, 9).value
            if req and req.startswith("{"):
                json.loads(req)
            resp = ws.cell(r, 10).value
            if resp and "\n{" in resp:
                json.loads(resp.split("\n", 1)[1])
        counts = {m: methods.count(m) for m in sorted(set(methods))}
        print(f"  {name}: {rows} APIs | Methods: {counts}")
    ws_sum = wb["Summary"]
    formulas = [
        cell.value
        for row in ws_sum.iter_rows()
        for cell in row
        if isinstance(cell.value, str) and cell.value.startswith("=")
    ]
    print(f"Total APIs verified: {total} | Summary formulas: {len(formulas)}")


def main() -> None:
    wb = Workbook()
    build_summary_sheet(wb)
    for title, apis, tab_color in SHEET_CONFIGS:
        populate_api_sheet(wb, title, apis, tab_color)

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    wb.save(OUTPUT_PATH)
    total = sum(len(apis) for _, apis, _ in SHEET_CONFIGS)
    print(f"Successfully generated {OUTPUT_PATH} with {len(wb.sheetnames)} sheets and {total} APIs.")
    verify_workbook(OUTPUT_PATH)


if __name__ == "__main__":
    main()
