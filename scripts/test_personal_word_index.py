import sqlite3
import struct
import tempfile
import unittest
import zlib
from contextlib import closing
from pathlib import Path

from personal_word_index import copy_indexed


class PersonalIndexTests(unittest.TestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        self.source = Path(root.name, "原始数据.sqlite")
        self.output = Path(root.name, "个人副本.sqlite")
        with closing(sqlite3.connect(self.source)) as db:
            db.executescript("""
                CREATE TABLE archives(id TEXT PRIMARY KEY, point TEXT, source TEXT, count INTEGER);
                CREATE TABLE words(archive TEXT, head TEXT, ipa TEXT, note TEXT, spelling TEXT, searchable TEXT);
                INSERT INTO archives VALUES ('a','北京','MCPDict',3);
                INSERT INTO words VALUES ('a','人','a','𠮷人','','人 a 𠮷人');
                INSERT INTO words VALUES ('a','月','b','月光','','月 b 月光');
                INSERT INTO words VALUES ('a','人','c','𠮷','','人 c 𠮷');
            """)

    def test_copy_postings_and_invalidation(self):
        before = self.source.read_bytes()
        self.assertTrue(copy_indexed(self.source, self.output))
        self.assertEqual(before, self.source.read_bytes())
        with closing(sqlite3.connect(self.output)) as db:
            for token in ['人','𠮷']:
                n, blob = db.execute('SELECT n,ids FROM personal_postings WHERE ch=?',(token,)).fetchone()
                self.assertEqual(n,2)
                self.assertEqual(struct.unpack('<II', zlib.decompress(blob)),(1,2))
            self.assertEqual(db.execute('SELECT version FROM personal_word_index').fetchone(),(1,))
            db.execute('UPDATE words SET note="修订"')
            self.assertIsNone(db.execute('SELECT version FROM personal_word_index').fetchone())
            db.rollback()
            db.execute('DELETE FROM archives')
            self.assertIsNone(db.execute('SELECT version FROM personal_word_index').fetchone())

    def test_duplicate_rows_require_merge_fallback(self):
        with closing(sqlite3.connect(self.source)) as db:
            db.executescript("""INSERT INTO words SELECT * FROM words LIMIT 1;
                              UPDATE archives SET count=4;""")
        self.assertFalse(copy_indexed(self.source, self.output))
        with closing(sqlite3.connect(self.output)) as db:
            self.assertIsNone(db.execute(
                "SELECT 1 FROM sqlite_master WHERE name='personal_word_index'").fetchone())
            self.assertEqual(db.execute('SELECT count(*) FROM words').fetchone(), (4,))

    def test_refuse_existing_path(self):
        with self.assertRaises(ValueError):
            copy_indexed(self.source, self.source)
        self.output.write_bytes(b'existing')
        with self.assertRaises(FileExistsError):
            copy_indexed(self.source, self.output)
        self.assertEqual(self.output.read_bytes(),b'existing')
