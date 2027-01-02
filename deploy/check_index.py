"""Validate a stationary R11f snapshot without starting or modifying the service."""
import hashlib
import sys
from pathlib import Path

def verify(root):
    db = root / 'mcpdict.db'
    idx = root / 'search-115.bin'
    def stamp():
        for ext in ('-wal', '-journal'):
            p = Path(str(db) + ext)
            if p.exists() and p.stat().st_size:
                raise ValueError('数据库有未完成的写入')
        return [(s.st_ino, s.st_mtime_ns, s.st_ctime_ns, s.st_size)
                for s in (db.stat(), idx.stat())]

    before = stamp()
    size = 1024 * 1024
    source = hashlib.sha256()
    with db.open('rb') as f:
        for part in iter(lambda: f.read(size), b''):
            source.update(part)
    expected = b'MCPQ115.5' + source.hexdigest().encode()
    h = hashlib.sha256()
    with idx.open('rb') as f:
        if f.read(len(expected)) != expected:
            raise ValueError('快照与索引不对应')
        h.update(expected)
        n = before[1][-1] - 32 - len(expected)
        if n < 4:
            raise ValueError('索引过短')
        while n:
            part = f.read(min(size,n))
            if not part:
                raise ValueError('索引截断')
            h.update(part)
            n -= len(part)
        if h.digest() != f.read(32) or before != stamp():
            raise ValueError('索引内容无效或快照已变化')
    print('PASS 数据库、索引版本及文件校验', source.hexdigest())

if __name__ == '__main__':
    try:
        verify(Path(sys.argv[1]))
    except (OSError,ValueError) as e:
        sys.exit(str(e))
