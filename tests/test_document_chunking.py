import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
from app.documents.chunking import chunk_pages


class DocumentChunkingTests(unittest.TestCase):
    def test_offsets_overlap_and_page_boundaries(self):
        pages = ['abcdefghij', '', 'second page']
        chunks = chunk_pages(pages, max_chars=6, overlap_chars=2)
        self.assertEqual([(c.page, c.start, c.end, c.text) for c in chunks], [
            (1, 0, 6, 'abcdef'), (1, 4, 10, 'efghij'),
            (3, 0, 6, 'second'), (3, 4, 10, 'nd pag'), (3, 8, 11, 'age'),
        ])
        for chunk in chunks:
            self.assertEqual(chunk.text, pages[chunk.page - 1][chunk.start:chunk.end])

    def test_empty_and_invalid_limits(self):
        self.assertEqual(chunk_pages(['', '   '], max_chars=5), [])
        for size, overlap in ((0, 0), (3, 3), (3, -1), (True, 0), (3, True)):
            with self.subTest(size=size, overlap=overlap), self.assertRaises(ValueError):
                chunk_pages(['text'], max_chars=size, overlap_chars=overlap)
        with self.assertRaises(TypeError):
            chunk_pages([None], max_chars=5)
