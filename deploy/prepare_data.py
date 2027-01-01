#!/usr/bin/env python3
"""Stage a verified pair of local read-only MCPDict databases. No downloads."""
import argparse
import datetime
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import sqlite3
import subprocess
import sys
import tempfile
from contextlib import closing

FILES = ('mcpdict.db', 'wordlists.sqlite')
REV = '028790aa45864cbae16b55756aa9fb6bc0e7789c'


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()


def snapshot(args):
    if args.container:
        script = """
        cd /app
        for f in mcpdict.db wordlists.sqlite; do
          test -f "$f" && test -r "$f" && test ! -L "$f" || exit 21
          for suffix in -wal -journal -shm; do
            if test -e "$f$suffix" || test -L "$f$suffix"; then
              echo "SQLite sidecar: $f$suffix" >&2
              exit 22
            fi
          done
          sha256sum "$f"
        done"""
        raw = subprocess.check_output(['docker', 'exec', args.container, 'sh', '-ec', script], text=True)
        result = {name: sha for sha, name in (line.split() for line in raw.splitlines())}
        require(set(result) == set(FILES) and all(re.fullmatch('[a-f0-9]{64}', x) for x in result.values()),
                '无法确认容器双库哈希')
        return result
    result = {}
    for name in FILES:
        p = (args.from_dir / name).resolve(strict=True)
        require(p.is_file(), '缺少常规文件 ' + name)
        for suffix in ('-wal', '-journal', '-shm'):
            require(not os.path.lexists(str(p) + suffix), '存在 SQLite 活动文件 ' + name + suffix)
        result[name] = digest(p)
    return result


def validate(db, schema):
    require(db.execute('PRAGMA quick_check(1)').fetchone() == ('ok',), 'SQLite 快速检查失败')
    for table, fields in schema.items():
        cols = {r[1] for r in db.execute('PRAGMA table_info(' + table + ')')}
        missing = set(fields.split()) - cols
        require(not missing, '缺少字段 %s: %s' % (table, sorted(missing)))


def characters(path):
    with closing(sqlite3.connect(path)) as db:
        validate(db, {
            'site_coordinates': 'system revision',
            'info': '語言 簡稱 版本 文件名 方言島 地圖集二排序 地圖集二顏色 地圖集二分區 音典排序 音典顏色 音典分區 音典過渡分區 省 市 縣 鎮 村 自然村 經緯度 錄入人 維護人 字表來源 參考文獻 補充閲讀 音系說明 聲調 歷史音 同音字表 字數 □數 音節數 不帶調音節數',
            'langs': '字組 語言 讀音 註釋',
            'mcpdict': '漢字 說文 集韻 康熙 匯纂 漢大 異體字 字形變體 字形描述 部件檢索 兩分 總筆畫數 部首餘筆 五筆畫 五筆86 五筆98 五筆06 倉頡三代 倉頡五代 倉頡六代 山人 分類',
        })
        records = db.execute('SELECT system,revision FROM site_coordinates').fetchall()
        require(len(records) == 1, '坐标版本不唯一')
        system, revision = records[0]
        require(system in ('BD09', 'WGS84') and re.fullmatch('[a-f0-9]{40}', revision or ''), '未知坐标来源')
        version = db.execute("SELECT 版本 FROM info WHERE 簡稱='漢字'").fetchone()
        require(version and datetime.date.fromisoformat(version[0]) >= datetime.date(2026, 12, 29),
                '字库早于已验证版本 20261229 或缺少版本记录')
        rows = db.execute("SELECT rowid,簡稱,經緯度 FROM info WHERE 音典顏色<>''").fetchall()
        points = {n: v for _, n, v in rows}
        chars = db.execute('SELECT count(*) FROM mcpdict').fetchone()[0]
        readings = db.execute('SELECT count(*) FROM langs').fetchone()[0]
        require(len(rows) == len(points) >= 3613 and chars >= 101999 and readings >= 5243846,
                '字库规模低于已核对基线，需人工比对版本')
        if revision == REV and version[0] == '2026-12-29':
            require((len(rows), chars, readings) == (3613, 101999, 5243846), '20261229 字库数量不符')
        if system == 'BD09':
            originals = db.execute('SELECT name,position FROM site_wgs84').fetchall()
            raw = dict(originals)
            require(len(originals) == len(raw) and raw.keys() == points.keys(), '原始坐标与语言点不一致')
            for name, pos in raw.items():
                require(bool(pos) == bool(points[name]), '原始坐标缺失 ' + name)
                if pos:
                    lon, lat = map(float, pos.split(','))
                    require(-180 <= lon <= 180 and -90 <= lat <= 90, '无效原始坐标 ' + name)
            with db:
                db.executemany('UPDATE info SET 經緯度=? WHERE rowid=?',
                               [(raw[n], i) for i, n, pos in rows if pos != raw[n]])
                db.execute("UPDATE site_coordinates SET system='WGS84'")
                require(dict(db.execute("SELECT 簡稱,經緯度 FROM info WHERE 音典顏色<>''")) == raw,
                        '恢复原始坐标失败')
            points = raw
            validate(db, {})
        if revision == REV:
            require(points.get('北京') == '116.388680,39.885030', '北京 WGS-84 坐标不符')
        return dict(version=version[0], revision=revision, points=len(rows), characters=chars,
                    readings=readings, inputCoordinates=system, coordinates='WGS84')


def vocabulary(path, revision):
    with closing(sqlite3.connect(path.as_uri() + '?mode=ro&immutable=1', uri=True)) as db:
        validate(db, {'archives': 'id source point metadata count', 'words': 'archive head ipa note spelling searchable'})
        counts = dict(db.execute('SELECT archive,count(*) FROM words GROUP BY archive'))
        total = len(counts)
        tables = words = 0
        for key, source, meta, count in db.execute('SELECT id,source,metadata,count FROM archives'):
            require(counts.pop(key, 0) == count, '词条数与目录不符 ' + str(key))
            if source == 'MCPDict':
                require(json.loads(meta).get('sourceRevision') == revision, '字词表修订版本不同 ' + key)
                tables += 1
                words += count
        require(not counts and tables >= 70 and words >= 285987, '词库有孤立条目或规模低于已核对基线')
        if revision == REV:
            require((tables, words) == (70, 285987), '20261229 词库数量不符')
        return dict(tables=tables, words=words, allNonEmptyArchives=total)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sources = parser.add_mutually_exclusive_group(required=True)
    sources.add_argument('--from-dir', type=Path)
    sources.add_argument('--container')
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    if args.container is not None:
        require(re.fullmatch('[a-zA-Z0-9][a-zA-Z0-9_.-]*', args.container), '无效容器名')
        args.container = subprocess.check_output(['docker', 'inspect', '--type', 'container', '-f',
                                                  '{{.Id}}', args.container], text=True).strip()
        require(re.fullmatch('[a-f0-9]{64}', args.container), '无法唯一识别容器')
    os.umask(0o077)
    target = args.output.absolute()
    require(not os.path.lexists(target), '目标目录已存在')
    target.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='.preparing-', dir=target.parent) as tmp:
        root = Path(tmp).resolve()
        before = snapshot(args)
        for name in FILES:
            with (root / name).open('xb') as out:
                if args.container:
                    subprocess.run(['docker', 'exec', args.container, 'cat', '/app/' + name], stdout=out, check=True)
                else:
                    with (args.from_dir / name).open('rb') as inp:
                        shutil.copyfileobj(inp, out, 1024 * 1024)
            require(digest(root / name) == before[name], '复制哈希不一致 ' + name)
        require(snapshot(args) == before, '原库在复制期间发生变动')
        char = characters(root / FILES[0])
        word = vocabulary(root / FILES[1], char['revision'])
        subprocess.run([sys.executable, '-I', '-B', str(Path(__file__).with_name('export-picker-flags.py')),
                        str(root / FILES[0]), str(root / 'flags.json')], check=True)
        flags = json.loads((root / 'flags.json').read_text(encoding='utf-8'))
        require({'island','history','historyColors','editors','transitions'} <= flags.keys(), '选择器数据不完整')
        names = (*FILES, 'flags.json')
        require({p.name for p in root.iterdir()} == set(names), '发现额外的 SQLite 活动文件')
        manifest = dict(source=args.container or 'directory', before=before, character=char, vocabulary=word,
                        sha256={n: digest(root / n) for n in names})
        require(manifest['sha256'][FILES[1]] == before[FILES[1]], '词库不应被改动')
        text = json.dumps(manifest, ensure_ascii=False, indent=2)
        (root / 'manifest.json').write_text(text + '\n', encoding='utf-8')
        for name in names:
            (root / name).chmod(0o644)
        require(not os.path.lexists(target), '目标目录已出现，请重新检查')
        root.rename(target)
        target.chmod(0o755)
        print(text)


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, TypeError, sqlite3.Error, subprocess.SubprocessError) as exc:
        sys.exit('未发布数据副本，请检查源库、挂载、版本与可用空间。' + str(exc))
