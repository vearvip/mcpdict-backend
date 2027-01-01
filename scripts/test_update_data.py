"""Offline integration checks for the scheduled update, run with unittest discover -s scripts."""
import json
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

import update_data

DETAILS = {"北京": {"語言": "北京話", "經緯度": "116.388680,39.885030"}}
TABLE = {"語言": "北京話", "文件名": "test.tsv", "經緯度": "116.401314,39.892769"}
TSV = "詞語\t音標\t解釋\t拼音\n來\tlai\t解釋\tlai\n".encode()


def prepare(target):
    with closing(sqlite3.connect(target)) as db:
        db.executescript("""
            CREATE TABLE info(簡稱,語言,經緯度);
            INSERT INTO info VALUES ('北京','北京話','116.401314,39.892769');
            CREATE TABLE mcpdict(漢字);
            INSERT INTO mcpdict VALUES ('來');
        """)


class UpdateTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.directory = Path(folder.name)
        self.chars = self.directory / "mcpdict.db"
        self.words = self.directory / "wordlists.sqlite"

    def refresh(self, rev, files, catalog=None):
        if catalog is None:
            catalog = {"北京": TABLE}
        with patch("update_data.revision_data", return_value=(rev, DETAILS)), patch(
            "sync_words.get", side_effect=[json.dumps(catalog), *files]
        ) as get:
            update_data.refresh(self.directory, prepare)
            self.assertEqual(get.call_count, len(files) + 1)

    def test_word_source_with_definition_and_note(self):
        self.refresh("20261229", ["汉字\t音标\t释义\t注释\t拼音\n來\tlai\t義\t地方\tlái\n來\tlai\t義\t地方\tlái\n".encode()])
        with closing(sqlite3.connect(self.words)) as db:
            self.assertEqual(db.execute("select head,ipa,note,spelling from words").fetchall(),
                             [("來","lai","義（地方）","lái")])
            self.assertIn("义（地方）",db.execute("select searchable from words").fetchone()[0])

    def test_coordinates_cache_and_retirement(self):
        self.refresh("first", [TSV])
        self.refresh("first", [])
        with closing(sqlite3.connect(self.chars)) as db:
            self.assertEqual(db.execute("SELECT 經緯度 FROM info").fetchone()[0], DETAILS["北京"]["經緯度"])
            self.assertEqual(db.execute("SELECT system FROM site_coordinates").fetchone()[0], "WGS84")
        with closing(sqlite3.connect(self.words)) as db:
            meta = json.loads(db.execute("SELECT metadata FROM archives").fetchone()[0])
            self.assertEqual(meta["經緯度"], DETAILS["北京"]["經緯度"])
            self.assertEqual(meta["coordinateSystem"], "WGS84")
            db.execute("INSERT INTO archives VALUES ('other','方音圖鑑','其他','{}',1)")
            db.commit()
        self.refresh("next", [TSV], {"新表": TABLE})
        with closing(sqlite3.connect(self.words)) as db:
            self.assertEqual(set(db.execute("SELECT point FROM archives")), {("新表",), ("其他",)})
            self.assertEqual(db.execute("SELECT archive FROM words").fetchall(), [("MCPDict/新表",)])

    def test_failed_download_and_invalid_input_preserve_both_files(self):
        self.refresh("first", [TSV])
        before = self.chars.read_bytes(), self.words.read_bytes()
        for bad in [TimeoutError(), b"bad header", TSV.splitlines()[0]]:
            with self.assertRaises((TimeoutError, ValueError)):
                self.refresh("second", [TSV, bad], {"北京": TABLE, "新表": TABLE})
            self.assertEqual((self.chars.read_bytes(), self.words.read_bytes()), before)


if __name__ == "__main__":
    unittest.main()
