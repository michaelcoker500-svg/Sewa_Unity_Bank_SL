"""Bounded PDF/DOCX/TXT extraction with honest source locations."""
from dataclasses import dataclass
import hashlib
import io
import re
from zipfile import ZipFile, BadZipFile
from xml.etree import ElementTree as ET

MAX_TEXT = 500_000
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'

@dataclass
class ExtractedChunk:
    text: str
    page: int | None
    page_end: int | None
    heading: str
    reference: str
    start: int
    end: int
    sequence: int = 0

@dataclass
class Extraction:
    title: str
    text: str
    chunks: list
    status: str
    error: str = ''
    page_count: int | None = None

def xml(data):
    if b'<!DOCTYPE' in data.upper() or b'<!ENTITY' in data.upper(): raise ValueError('Unsafe XML')
    return ET.fromstring(data)

def sections(text):
    heading = ''
    start = 0
    for match in re.finditer(r'(?m)^([^\n]{1,120})\n', text):
        line = match.group(1).strip()
        if re.match(r'^(?:\d+(?:\.\d+)*[.)]?\s+|#{1,6}\s+)',line) or (len(line)>3 and line.isupper() and any(c.isalpha() for c in line)):
            if match.start()>start: yield heading, start, text[start:match.start()]
            heading, start = line.lstrip('# '), match.start()
    if text[start:].strip(): yield heading, start, text[start:]

def split_section(text, *, page, heading='', reference='', offset=0):
    start = 0
    while start < len(text):
        end = min(start+1600,len(text))
        if end < len(text):
            # Prefer paragraphs, then sentences/words, never discard source text.
            boundary=max(text.rfind('\n\n',start+700,end),text.rfind('. ',start+700,end))
            if boundary<0:boundary=text.rfind(' ',start+700,end)
            if boundary>start:end=boundary+1
        if text[start:end].strip():
            yield ExtractedChunk(text[start:end],page,page,heading[:300],reference[:300],offset+start,offset+end)
        if end == len(text):break
        overlap=max(start+1,end-160)
        next_space=text.find(' ',overlap,end)
        start=next_space+1 if next_space>=0 else end

def extract_document(data, filename):
    suffix=filename.rsplit('.',1)[-1].lower()
    title=''; pieces=[]; chunks=[]; page_count=None
    try:
        if suffix=='txt':
            text=data.decode('utf-8-sig'); pieces=[text]; page_count=1
            for heading,offset,part in sections(text):chunks.extend(split_section(part,page=1,heading=heading,reference='Text document',offset=offset))
        elif suffix=='pdf':
            if not data.startswith(b'%PDF-'):return Extraction('', '', [], 'failed', 'Invalid PDF signature.')
            from pypdf import PdfReader
            reader=PdfReader(io.BytesIO(data))
            if reader.is_encrypted or len(reader.pages)>200:return Extraction('', '', [], 'failed', 'Encrypted PDF or page limit exceeded.')
            title=str((reader.metadata or {}).get('/Title','')).strip()[:200]
            page_count=len(reader.pages)
            for number,page in enumerate(reader.pages,1):
                text=page.extract_text() or ''; pieces.append(text)
                if sum(map(len,pieces))>MAX_TEXT:raise ValueError('Text limit')
                for heading,offset,part in sections(text):chunks.extend(split_section(part,page=number,heading=heading,reference=f'Page {number}',offset=offset))
        elif suffix=='docx':
            with ZipFile(io.BytesIO(data)) as package:
                entries=package.infolist()
                if len(entries)>2000 or sum(item.file_size for item in entries)>50*1024*1024 or any(item.flag_bits&1 for item in entries):raise ValueError('Invalid Word package')
                if 'docProps/core.xml' in package.namelist():
                    core=xml(package.read('docProps/core.xml')); title=core.findtext('{http://purl.org/dc/elements/1.1/}title','')[:200]
                document=xml(package.read('word/document.xml'))
                heading=''; offset=0
                # DOCX has no reliable physical pagination without a layout engine.
                # Preserve styled headings and paragraph references; never invent pages.
                for number,paragraph in enumerate(document.iter(W+'p'),1):
                    text=''.join(node.text or '' for node in paragraph.iter(W+'t'))
                    if not text.strip():continue
                    style=paragraph.find(W+'pPr/'+W+'pStyle')
                    if style is not None and re.match(r'(heading|title)',style.get(W+'val',''),re.I):heading=text[:300]
                    pieces.append(text)
                    chunks.extend(split_section(text,page=None,heading=heading,reference=f'Paragraph {number}',offset=offset))
                    offset+=len(text)+1
                    if offset>MAX_TEXT:raise ValueError('Text limit')
                for part in ('word/footnotes.xml','word/endnotes.xml'):
                    if part not in package.namelist():continue
                    for number,note in enumerate(xml(package.read(part)),1):
                        text=' '.join(node.text or '' for node in note.iter(W+'t'))
                        if text.strip():
                            pieces.append(text);chunks.extend(split_section(text,page=None,heading='Document references',reference=f'{part.split("/")[-1]} note {number}',offset=offset));offset+=len(text)+1
        else:return Extraction('', '', [], 'unsupported', 'Use PDF, DOCX or UTF-8 TXT. Convert legacy DOC files locally to DOCX.')
        text=('\n\f\n' if suffix=='pdf' else '\n').join(pieces)
        if len(text)>MAX_TEXT:raise ValueError('Text limit')
        for index,chunk in enumerate(chunks,1):chunk.sequence=index
        return Extraction(title,text,chunks,'ready' if chunks else 'ocr_required' if suffix=='pdf' else 'no_text',
                          '' if chunks else 'No extractable text; scanned PDFs require OCR.',page_count)
    except ImportError:return Extraction('', '', [], 'parser_unavailable', 'Install the required PDF parser.')
    except (Exception, BadZipFile):return Extraction('', '', [], 'failed', 'The file could not be extracted safely or exceeded processing limits.')

def text_hash(value):return hashlib.sha256(value.encode('utf-8')).hexdigest()
