"""Build a dependency-free, printable PDF from the BankWise defense guide."""
from pathlib import Path
import re
import textwrap
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'project-guides' / 'BANKWISE_PROJECT_DEFENSE_GUIDE.md'
OUTPUT = ROOT / 'BankWise_Project_Defense_Guide.pdf'
PAGE_W, PAGE_H = 612, 792
LEFT, RIGHT = 52, 54
TOP, BOTTOM = 724, 58
GREEN = '0.07 0.31 0.22'
DARK = '0.13 0.18 0.16'
GREY = '0.34 0.39 0.37'


def ascii_text(value):
    value = value.replace('`', '').replace('**', '').replace('__', '')
    value = value.replace('|', '  |  ').replace('->', 'to')
    value = unicodedata.normalize('NFKD', value)
    return value.encode('ascii', 'ignore').decode('ascii').strip()


def escape_pdf(value):
    return value.replace('\\', '\\\\').replace('(', '\\(').replace(')', '\\)')


class Document:
    def __init__(self):
        self.pages = []
        self.current = []
        self.y = TOP
        self.start_page()

    def start_page(self):
        if self.current:
            self.pages.append(self.current)
        self.current = [
            f'{GREEN} rg 0 {PAGE_H-48} {PAGE_W} 48 re f',
            f'BT /F2 9 Tf 1 1 1 rg {LEFT} {PAGE_H-30} Td (BANKWISE  |  PROJECT DEFENSE GUIDE) Tj ET',
        ]
        self.y = TOP

    def add_text(self, value, size=10, font='F1', color=DARK, indent=0, line_gap=None):
        value = ascii_text(value)
        if not value:
            self.y -= 7
            return
        width = max(25, int((PAGE_W-LEFT-RIGHT-indent)/(size*0.51)))
        lines = textwrap.wrap(value, width=width, break_long_words=True, break_on_hyphens=False) or ['']
        leading = line_gap or size*1.42
        for line in lines:
            if self.y < BOTTOM+leading:
                self.start_page()
            self.current.append(
                f'BT /{font} {size} Tf {color} rg {LEFT+indent:.1f} {self.y:.1f} Td ({escape_pdf(line)}) Tj ET')
            self.y -= leading

    def heading(self, value, level):
        if level == 1:
            self.y -= 5
            self.add_text(value, size=20, font='F2', color=GREEN, line_gap=26)
            self.y -= 3
        elif level == 2:
            self.y -= 7
            self.add_text(value, size=14, font='F2', color=GREEN, line_gap=19)
            self.y -= 1
        else:
            self.y -= 4
            self.add_text(value, size=11, font='F2', color=DARK, line_gap=15)

    def render(self, markdown):
        in_code = False
        for raw in markdown.splitlines():
            line = raw.rstrip()
            if line.strip().startswith('```'):
                in_code = not in_code
                self.y -= 3
                continue
            if not line.strip():
                self.y -= 5
                continue
            if line.startswith('# '):
                self.heading(line[2:], 1)
            elif line.startswith('## '):
                self.heading(line[3:], 2)
            elif line.startswith('### '):
                self.heading(line[4:], 3)
            elif re.fullmatch(r'\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?', line):
                continue
            elif line.startswith('> '):
                self.add_text(line[2:], size=10, font='F2', color=GREEN, indent=16)
            elif line.startswith('- '):
                self.add_text('*  '+line[2:], size=9.6, color=DARK, indent=8)
            elif re.match(r'^\d+\.\s', line):
                self.add_text(line, size=9.6, color=DARK, indent=5)
            elif line.startswith('|'):
                self.add_text(line.strip('|'), size=8.6, color=GREY, indent=8)
            elif in_code:
                self.add_text(line, size=8.2, font='F3', color=DARK, indent=12, line_gap=11)
            else:
                self.add_text(line, size=9.7, color=DARK)
        if self.current:
            self.pages.append(self.current)
        for number, commands in enumerate(self.pages, start=1):
            commands.extend([
                f'0.78 0.81 0.79 RG 1 w {LEFT} 45 m {PAGE_W-RIGHT} 45 l S',
                f'BT /F1 8 Tf {GREY} rg {LEFT} 29 Td (Educational banking simulation  |  Page {number} of {len(self.pages)}) Tj ET',
            ])
        return self.pages


def build_pdf(pages):
    objects = [None] * 6
    objects[1] = b'<< /Type /Catalog /Pages 2 0 R >>'
    objects[3] = b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
    objects[4] = b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
    objects[5] = b'<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>'
    page_ids = []
    for commands in pages:
        content_id = len(objects)
        stream = ('\n'.join(commands)).encode('ascii')
        objects.append(b'<< /Length '+str(len(stream)).encode()+b' >>\nstream\n'+stream+b'\nendstream')
        page_id = len(objects)
        objects.append((f'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {PAGE_W} {PAGE_H}] '
                        f'/Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> '
                        f'/Contents {content_id} 0 R >>').encode())
        page_ids.append(page_id)
    objects[2] = (f'<< /Type /Pages /Count {len(page_ids)} /Kids ['+
                  ' '.join(f'{item} 0 R' for item in page_ids)+'] >>').encode()
    output = bytearray(b'%PDF-1.4\n%BankWise educational guide\n')
    offsets = [0]
    for index, obj in enumerate(objects[1:], start=1):
        offsets.append(len(output))
        output.extend(f'{index} 0 obj\n'.encode()+obj+b'\nendobj\n')
    xref = len(output)
    output.extend(f'xref\n0 {len(objects)}\n'.encode())
    output.extend(b'0000000000 65535 f \n')
    for offset in offsets[1:]:
        output.extend(f'{offset:010d} 00000 n \n'.encode())
    output.extend(f'trailer\n<< /Size {len(objects)} /Root 1 0 R /Info << /Title (BankWise Project Defense Guide) /Producer (BankWise local PDF generator) >> >>\nstartxref\n{xref}\n%%EOF\n'.encode())
    return bytes(output)


def main():
    markdown = SOURCE.read_text(encoding='utf-8')
    pages = Document().render(markdown)
    OUTPUT.write_bytes(build_pdf(pages))
    print(f'Created {OUTPUT.name}: {len(pages)} pages, {OUTPUT.stat().st_size} bytes')


if __name__ == '__main__':
    main()
