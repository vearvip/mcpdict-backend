import hashlib
import unittest
from unittest.mock import patch

import online_tables as online


class OnlineTables(unittest.TestCase):
    def test_integrity_requires_exact_blob_and_size(self):
        raw = "甲\tka1\t\n".encode()
        entry = dict(size=len(raw), sha=hashlib.sha1(f"blob {len(raw)}\0".encode() + raw).hexdigest())
        self.assertEqual(online.checked(raw, entry), raw.decode())
        for changed in (raw[:-1], raw.replace(b'1', b'2')):
            with self.assertRaises(ValueError):
                online.checked(changed, entry)

    def test_no_user_chosen_url_or_unverified_paths(self):
        with patch.object(online, 'fetch') as fetch:
            with self.assertRaises(ValueError):
                online.manifest("master")
            for name in ['../../bad', '..', 'https://example.com', 'x\\y', 'x\0y']:
                with self.assertRaises(ValueError):
                    online.extract('0' * 40, dict(name=name, metadata={'簡稱': name}, kind='char'))
                with self.assertRaises(ValueError):
                    online.extract('0' * 40, dict(name='甲', metadata={'簡稱': '甲', '文件名': name}, kind='word'))
            fetch.assert_not_called()

    def test_manual_refresh_rechecks_master_then_reuses_same_revision(self):
        known = 'a' * 40
        with patch.object(online.json, 'load', return_value={'action': 'catalog', 'known': known}), \
                patch.object(online, 'head', return_value=known) as head, \
                patch.object(online, 'manifest') as manifest:
            self.assertEqual(online.run(), {'revision': known, 'unchanged': True})
            head.assert_called_once()
            manifest.assert_not_called()
            head.return_value = 'b' * 40
            online.run()
            manifest.assert_called_once_with('b' * 40)

    def test_android_grouping_and_annotations(self):
        data = ('#漢字\t音標\t解釋\n□\tka1\t拿石头~他\n'
                '甲\tka1\t\n甲\tka2-\t來不~\n甲\tka1\t\n𠮷\tka1\t\n'
                '乙\tka3+\t\n')
        meta = {'簡稱': '測試', '方言島': False}
        self.assertEqual(online.character_rows(data, meta), [
            ['□', 'ka1', '拿 石 头 ~ 他'], ['甲 𠮷', 'ka1', ''],
            ['甲', 'ka2', '(白)來 不*甲*'], ['乙', 'ka3', '又']])
        self.assertEqual(meta['字數'], 4)
        self.assertEqual(meta['□數'], 1)
        self.assertEqual(meta['coordinateSystem'], 'WGS84')
        with self.assertRaises(ValueError):
            online.character_rows('甲\tka1\n不完整', meta)

    def test_word_formats_line_breaks_and_exact_duplicates(self):
        self.assertEqual(online.word_rows('詞語\t音標\t解釋\t拼音\n甲\tka\t"甲\n乙"\t\n甲\tka\t"甲\n乙"\t'),
                         [('甲', 'ka', '甲\n乙', '')])
        self.assertEqual(online.word_rows('汉字\t音标\t释义\t注释\t拼音\n甲\tka\t甲\t乙\t\n乙\tj\t乙\t乙\tyi'),
                         [('甲', 'ka', '甲（乙）', ''), ('乙', 'j', '乙（乙）', 'yi')])
        with self.assertRaises(ValueError):
            online.word_rows('詞語\t音標\t解釋\t拼音\n甲\tka')

class Word112(unittest.TestCase):
    def test_word_download_112(self):
        header = '汉字\t音标\t释义\t注释\t拼音\n'
        raw = '\ufeff' + header + '起风\t\t刮风\t开始刮风\tqǐ fēng\r\n𰻞\tpiaŋ\t"例\t句\n""引文"""\t\t\n甲\t\t\t補充\t\n甲\t\t\t補充\t'
        self.assertEqual(online.word_rows(raw), [('起风','','刮风（开始刮风）','qǐ fēng'),('𰻞','piaŋ','例\t句\n"引文"',''),('甲','','（補充）','')])
        self.assertEqual(online.word_rows("詞語\t拼音\t解釋\n日頭\tnit\t太陽"), [('日頭','nit','太陽','')])
        self.assertEqual(len(online.word_rows(header+'流\ta\t\t\t\n\uf9ca\ta\t\t\t\n流\ta\t\t\t')), 2)
        for bad in (header,header+'甲\ta\tb\tc',header+'甲\tb\t"broken\t\t',header+'甲\ta\t\0\t\t'):
            with self.assertRaises(ValueError):
                online.word_rows(bad)
