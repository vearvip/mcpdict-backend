"""Verified, on-demand osfans/MCPDict downloads for the private test server.

Only normalized output and the two official manifests are read. Nothing
downloaded is executed, written to disk, or installed into the active DBs.
"""
import csv
import hashlib
import io
import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path, PurePosixPath
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import HTTPRedirectHandler, Request, build_opener

sys.path.insert(0, str(Path(__file__).resolve().parent))
from word_tsv import word_rows

API = "https://api.github.com/repos/osfans/MCPDict/"
RAW = "https://raw.githubusercontent.com/osfans/MCPDict/"
CHARS = "tools/tables/output/"
WORDS = "wordtools/tables/"
MAX_BYTES = 20_000_000
MAX_LINES = 250_000
SHA = re.compile("[a-f0-9]{40}")
BAD_DATA = "在线目录或表格格式不兼容，请重新更新目录后再试。"
BAD_BLOB = "在线表格未通过文件大小或 Git 校验，已保留原数据。"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def fetch(url, limit=MAX_BYTES):
    headers = {"User-Agent": "MCPDict-Personal-Web", "Cache-Control": "no-cache"}
    def read(target, timeout):
        request = Request(target, headers=headers)
        with build_opener(NoRedirect).open(request, timeout=timeout) as reply:
            data = reply.read(limit + 1)
            if reply.status != 200 or len(data) > limit:
                raise ValueError(BAD_BLOB)
            return data
    if not url.startswith(RAW):
        return read(url, 35)
    try:
        return read(url, 6)
    except HTTPError:
        raise
    except OSError:
        revision, path = url[len(RAW):].split("/", 1)
        if not SHA.fullmatch(revision) or not path:
            raise ValueError(BAD_BLOB)
        headers["Accept"] = "application/vnd.github.raw+json"
        return read(API + "contents/" + path + "?ref=" + revision, 30)


def checked(raw, entry):
    size = entry['size']
    if (not 0 < size <= MAX_BYTES or len(raw) != size or
            hashlib.sha1(f"blob {size}\0".encode() + raw).hexdigest() != entry['sha']):
        raise ValueError(BAD_BLOB)
    return raw.decode("utf-8-sig")


def safe_name(value):
    return (isinstance(value, str) and 0 < len(value) <= 240 and
            value not in (".", "..") and not re.search(r"[\x00-\x1f/\\]", value))


def head():
    revision = json.loads(fetch(API + 'commits/master'))['sha']
    if not SHA.fullmatch(revision):
        raise ValueError(BAD_DATA)
    return revision


def manifest(revision):
    if not SHA.fullmatch(revision):
        raise ValueError(BAD_DATA)
    base = RAW + revision + "/"
    char_file, word_file = CHARS + "_詳情.json", WORDS + "_詞表檔案.json"
    with ThreadPoolExecutor(3) as pool:
        tree = pool.submit(fetch, API + 'git/trees/' + revision + '?recursive=1')
        char = pool.submit(fetch, base + quote(char_file))
        word = pool.submit(fetch, base + quote(word_file))
        result = json.loads(tree.result())
        if result.get('truncated') or result['sha'] != revision:
            raise ValueError("无法获取完整目录，请稍后重试。")
        files = {node['path']: node for node in result['tree'] if node['type'] == 'blob'}
        details = json.loads(checked(char.result(), files[char_file]))
        vocabulary = json.loads(checked(word.result(), files[word_file]))
    if not details or not vocabulary:
        raise ValueError(BAD_DATA)
    # Mirror sync_words.py: word-only points can still use BD-09.
    shared = [m['經緯度'] == details[n]['經緯度'] for n, m in vocabulary.items()
              if m.get('經緯度') and details.get(n, {}).get('經緯度')]
    system = "WGS84" if sum(shared) > len(shared) / 2 else "BD09"
    tables = []
    for kind, catalog in [('char', details), ('word', vocabulary)]:
        for name, meta in catalog.items():
            if (not safe_name(name) or len(name) > 60 or meta['簡稱'] != name or
                    not isinstance(meta['語言'], str) or not isinstance(meta['地圖集二分區'], str)):
                raise ValueError(BAD_DATA)
            if kind == 'char':
                path = CHARS + name + '.tsv'
                if path not in files:  # directory entries not yet published as tables
                    continue
                # Use the transformed source filename when that file is in Git.
                source = meta.get('文件名', '')
                if source and 'tools/tables/data/' + source not in files:
                    converted = str(PurePosixPath(source).with_suffix('.tsv'))
                    if 'tools/tables/data/' + converted in files:
                        meta['文件名'] = converted
            else:
                if not safe_name(meta['文件名']):
                    raise ValueError(BAD_DATA)
                path = WORDS + 'data/' + meta['文件名']
                coord = details.get(name, {}).get('經緯度')
                if coord:
                    meta['經緯度'] = coord
                meta['coordinateSystem'] = "WGS84" if coord else system
                meta['sourceRevision'] = revision
            entry = files[path]
            if not 0 < entry['size'] <= MAX_BYTES or not SHA.fullmatch(entry['sha']):
                raise ValueError(BAD_DATA)
            tables.append(dict(kind=kind, name=name, full=meta['語言'], area=meta['地圖集二分區'],
                               version=meta.get('版本') or meta.get('版本/更新時間') or '',
                               bytes=entry['size'], blob=entry['sha'], metadata=meta))
    if not any(t['kind'] == 'char' for t in tables):
        raise ValueError(BAD_DATA)
    return tables


# osfans tools/tables/_表.py: insert word breaks for FTS, expand variants
# and group unannotated homophones in first-appearance order, as in langs.
NON_PHONETIC = {'普通話', '文獻上古', '東干甘肅話', '1792宜興'}
MARKS = dict(zip('+-*/\\=?@', ['又', '白', '俗', '書', '語', '文', '存疑', '訓']))
SPLIT = re.compile(r'([~□〇\u3400-\u9fff\uf900-\ufaff\U00020000-\U0002f7ff\U0002fa20-\U0003347f])')


def reading_note(reading, note):
    if note:
        if (note.startswith('{') and note.endswith('}') and '{' not in note[1:-1] or
                note.startswith('(') and note.endswith(')') and '(' not in note[1:-1]):
            note = note[1:-1]
        tokens = filter(None, SPLIT.split(note.strip()))
        note = re.sub(r' ?([,:;?!()]) ?', r'\1', ' '.join(tokens).replace('   ', '  '))
    if reading[-1] in MARKS and reading.count('*') <= 1:
        note = '(' + MARKS[reading[-1]] + ')' + note
        reading = reading[:-1]
    if re.fullmatch(r'\([^()]*\)', note):
        note = note[1:-1]
    if not reading:
        raise ValueError(BAD_DATA)
    return reading, note


def character_rows(text, metadata):
    chars = {}
    for i, raw in enumerate(io.StringIO(text), 1):
        if i > MAX_LINES:
            raise ValueError(BAD_DATA)
        line = raw.rstrip('\r\n')
        if not line or line.startswith('#'):
            continue
        fields = line.split('\t', 2)
        if len(fields) < 2 or not 0 < len(fields[0]) <= 16 or not fields[1]:
            raise ValueError(BAD_DATA)
        char, reading, *tail = fields
        pair = reading_note(reading, tail[0] if tail else '')
        chars.setdefault(char, {})[pair] = None
    groups = {}
    for char, pairs in chars.items():
        for pair in pairs:
            groups.setdefault(pair, []).append(char)
    rows = []
    for (reading, note), group in groups.items():
        if not note:
            rows.append([' '.join(group), reading, ''])
            continue
        for char in group:
            text = note
            if '~' in note and char != '□' and metadata['簡稱'] not in NON_PHONETIC:
                text = note.replace('~', '*' + char + '*')
                text = re.sub(r'\* ([^* ])', r'*\1', text)
                text = re.sub(r'([^* ]) \*', r'\1*', text)
            rows.append([char, reading, text])
    # These four columns direct the build of raw source files, and never
    # appear in either the normalized Android output or its metadata.
    for k in ('字表格式', '跳過行數', '字表使用調值', '字聲韻調註列名'):
        metadata.pop(k, None)
    metadata['方言島'] = int(metadata['方言島'])
    metadata.setdefault('歷史音', 0)
    metadata['□數'] = len(chars.get('□', {}))
    metadata['字數'] = len(chars) + max(0, metadata['□數'] - 1)
    metadata['□數'] = metadata['□數'] or None
    metadata['coordinateSystem'] = 'WGS84'
    return rows


def extract(revision, item):
    name, meta = item['name'], item['metadata']
    if not SHA.fullmatch(revision) or not safe_name(name) or meta['簡稱'] != name:
        raise ValueError(BAD_DATA)
    if item['kind'] == 'char':
        path = CHARS + name + '.tsv'
    elif item['kind'] == 'word' and safe_name(meta['文件名']):
        path = WORDS + 'data/' + meta['文件名']
    else:
        raise ValueError(BAD_DATA)
    raw = fetch(RAW + revision + '/' + quote(path), item['bytes'])
    text = checked(raw, {'size': item['bytes'], 'sha': item['blob']})
    rows = character_rows(text, meta) if item['kind'] == 'char' else word_rows(text)
    if not rows:
        raise ValueError(BAD_DATA)
    return dict(kind=item['kind'], name=name, revision=revision, blob=item['blob'],
                metadata=meta, rows=rows)


def run():
    args = json.load(sys.stdin.buffer)
    if args['action'] == 'catalog':
        revision = head() if not args.get('revision') else args['revision']
        if revision == args.get('known'):
            return {'revision': revision, 'unchanged': True}
        return {'revision': revision, 'tables': manifest(revision)}
    if args['action'] == 'extract':
        return extract(args['revision'], args['item'])
    raise ValueError(BAD_DATA)


if __name__ == '__main__':
    try:
        response = run()
    except HTTPError as e:
        response = {'error': ('GitHub 暂时限制请求，请稍后重试。' if e.code in (403, 429)
                              else f'无法读取在线表格 (HTTP {e.code})，请稍后重试。')}
    except OSError:
        response = {'error': '无法连接 GitHub，请检查网络后重试。'}
    except ValueError as e:
        response = {'error': BAD_BLOB if str(e) == BAD_BLOB else BAD_DATA}
    except (StopIteration, KeyError, csv.Error, TypeError):
        response = {'error': BAD_DATA}
    sys.stdout.buffer.write(json.dumps(response, ensure_ascii=False, separators=(',', ':')).encode())
