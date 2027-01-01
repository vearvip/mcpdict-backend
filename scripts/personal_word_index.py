"""Build the optional substring index in a new personal word-database copy.

This runs at packaging/update time, never at server startup. A code point's
posting list is an increasing sequence of rowids. The server still verifies
the full normalized terms with instr() when a term has multiple code points.
"""
from array import array
from collections import defaultdict
from contextlib import closing
from pathlib import Path
import sqlite3
import sys
import zlib


def build_index(db):
    # The fast path can project a word row directly only when it represents
    # one result. Leave overlapping or duplicated imports on the merge path.
    checks = [
        "SELECT 1 FROM archives WHERE source IS NULL OR point IS NULL OR count IS NULL LIMIT 1",
        "SELECT 1 FROM archives GROUP BY point HAVING count(*) > 1 LIMIT 1",
        """SELECT 1 FROM archives a WHERE a.count !=
           (SELECT count(*) FROM words w WHERE w.archive=a.id) LIMIT 1""",
        """SELECT 1 FROM words w LEFT JOIN archives a ON a.id=w.archive
           WHERE w.rowid<=0 OR w.rowid>4294967295 OR a.id IS NULL
           OR w.head IS NULL OR w.ipa IS NULL OR w.note IS NULL OR w.spelling IS NULL
           OR w.searchable IS NULL LIMIT 1""",
        """SELECT 1 FROM words GROUP BY archive,head,ipa,note,spelling
           HAVING count(*)>1 LIMIT 1""",
    ]
    if any(db.execute(sql).fetchone() for sql in checks):
        return False
    postings = defaultdict(lambda: array('I'))
    for rowid, text in db.execute('SELECT rowid, searchable FROM words ORDER BY rowid'):
        for ch in set(text):
            if ch not in ' \t\r\n':
                postings[ch].append(rowid)
    with db:
        db.execute('CREATE INDEX personal_head ON words(head)')
        db.execute('CREATE TABLE personal_word_index(version INTEGER NOT NULL)')
        db.execute('CREATE TABLE personal_postings(ch TEXT PRIMARY KEY, n INTEGER, ids BLOB)')
        for ch, ids in postings.items():
            # Compress deltas rather than full IDs. Use a fixed width for fast,
            # bounded decoding into a Uint32Array on the desktop.
            for i in range(len(ids)-1, 0, -1):
                ids[i] -= ids[i-1]
            if sys.byteorder == 'big':
                ids.byteswap()
            db.execute('INSERT INTO personal_postings VALUES (?,?,?)',
                       (ch, len(ids), zlib.compress(ids.tobytes(), 3)))
        # A modified database must never silently use stale counts or rowids.
        for table in ('archives', 'words'):
            for action in ('INSERT', 'UPDATE', 'DELETE'):
                db.execute(f'''CREATE TRIGGER personal_change_{table}_{action}
                    AFTER {action} ON {table} BEGIN DELETE FROM personal_word_index; END''')
        db.execute('INSERT INTO personal_word_index VALUES(1)')
    return True


def copy_indexed(source, target):
    if source.resolve() == target.resolve():
        raise ValueError('必须指定独立输出文件')
    with target.open('xb'):
        pass
    try:
        with closing(sqlite3.connect(source.resolve().as_uri() + '?mode=ro', uri=True)) as reader, \
             closing(sqlite3.connect(target)) as writer:
            reader.backup(writer)
            indexed = build_index(writer)
            if writer.execute('PRAGMA quick_check').fetchall() != [('ok',)]:
                raise ValueError('数据库完整性检查失败')
            return indexed
    except BaseException:
        target.unlink(missing_ok=True)
        raise


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit('usage: personal_word_index.py old.sqlite new.sqlite')
    print('indexed' if copy_indexed(Path(sys.argv[1]), Path(sys.argv[2])) else 'merge mode')
