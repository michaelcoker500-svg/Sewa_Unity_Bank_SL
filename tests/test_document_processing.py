"""Synthetic parser fixtures; these are NOT replacement knowledge documents."""
import io
import sys
import unittest
from pathlib import Path
from zipfile import ZipFile
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'backend'))
from app.documents.processing import extract_document

def pdf_fixture():
    from pypdf import PdfWriter
    from pypdf.generic import DictionaryObject, NameObject, DecodedStreamObject
    writer=PdfWriter()
    for number in (1,2):
        page=writer.add_blank_page(width=612,height=792)
        font=DictionaryObject({NameObject('/Type'):NameObject('/Font'),NameObject('/Subtype'):NameObject('/Type1'),NameObject('/BaseFont'):NameObject('/Helvetica')})
        page[NameObject('/Resources')]=DictionaryObject({NameObject('/Font'):DictionaryObject({NameObject('/F1'):writer._add_object(font)})})
        stream=DecodedStreamObject();stream.set_data(f'BT /F1 12 Tf 72 720 Td (SECTION {number}) Tj 0 -24 Td (Synthetic parser fixture page {number} contains educational verification text.) Tj ET'.encode())
        page[NameObject('/Contents')]=writer._add_object(stream)
    output=io.BytesIO();writer.add_metadata({'/Title':'Synthetic parser fixture'});writer.write(output);return output.getvalue()

def word_fixture():
    output=io.BytesIO()
    with ZipFile(output,'w') as package:
        package.writestr('word/document.xml','''<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Access controls</w:t></w:r></w:p><w:p><w:r><w:t>Synthetic Word fixture preserves section references.</w:t></w:r></w:p></w:body></w:document>''')
        package.writestr('docProps/core.xml','''<core xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Synthetic Word fixture</dc:title></core>''')
    return output.getvalue()

class DocumentProcessingTests(unittest.TestCase):
    def test_real_pdf_parser_preserves_page_and_offsets(self):
        result=extract_document(pdf_fixture(),'fixture.pdf')
        self.assertEqual(result.status,'ready');self.assertEqual(result.page_count,2)
        self.assertEqual(result.title,'Synthetic parser fixture')
        self.assertEqual({chunk.page for chunk in result.chunks},{1,2})
        pages=result.text.split('\n\f\n')
        for chunk in result.chunks:self.assertEqual(chunk.text,pages[chunk.page-1][chunk.start:chunk.end])

    def test_docx_preserves_heading_and_does_not_invent_pages(self):
        result=extract_document(word_fixture(),'fixture.docx')
        self.assertEqual(result.status,'ready');self.assertEqual(result.title,'Synthetic Word fixture')
        self.assertTrue(all(chunk.page is None for chunk in result.chunks))
        self.assertTrue(any(chunk.heading=='Access controls' for chunk in result.chunks))
        self.assertTrue(all(chunk.reference.startswith('Paragraph') for chunk in result.chunks))

    def test_scanned_blank_pdf_is_not_claimed_indexed(self):
        from pypdf import PdfWriter
        output=io.BytesIO();writer=PdfWriter();writer.add_blank_page(100,100);writer.write(output)
        result=extract_document(output.getvalue(),'scanned.pdf')
        self.assertEqual(result.status,'ocr_required');self.assertEqual(result.chunks,[])

    def test_invalid_word_and_legacy_doc_are_explicit(self):
        self.assertEqual(extract_document(b'not a zip','file.docx').status,'failed')
        self.assertEqual(extract_document(b'legacy','file.doc').status,'unsupported')

    def test_long_section_is_bounded_and_sequence_is_stable(self):
        content=('SECTION ONE\n\n'+('Synthetic paragraph has source words and references. '*90)).encode()
        first=extract_document(content,'file.txt');second=extract_document(content,'file.txt')
        self.assertGreater(len(first.chunks),1)
        self.assertEqual([chunk.text for chunk in first.chunks],[chunk.text for chunk in second.chunks])
        self.assertEqual([chunk.sequence for chunk in first.chunks],list(range(1,len(first.chunks)+1)))
        self.assertTrue(all(len(chunk.text)<=1600 for chunk in first.chunks))
