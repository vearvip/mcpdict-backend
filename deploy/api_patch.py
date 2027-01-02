#!/usr/bin/env python3
"""在已核实的R11f 的 API 运行目录内安装查询更新 116。备份路径必须独立于全部公开目录。"""
import argparse
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import stat
import tempfile

DIST = Path(__file__).absolute().parent / 'runtime'
INDEX = 'server.js'
POINTER = 'ipa/current.json'
KNOWN = 'e73fa38f751dba25fa0a52b883bedfa3e0771f9b-1ebeee270077'
MARKER = '<meta name="mcpdict-release" content="R11f">'
FOLDERS = {'assets', 'fonts', 'ipa', 'notices', 'rime', 'vendor'}
FILES = {INDEX, 'build-search.js', 'search-worker.js', 'acoustics.wasm', 'favicon.ico', 'grid.png', 'logo.webp',
         'provinces.json', 'rime-variants.json', 'sitemap.xml', 'L9PxMvhJOP.txt'}


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def safe(path):
    path = Path(path)
    require('..' not in path.parts, f'禁止路径回退 {path}')
    path = path.absolute()
    for p in (*reversed(path.parents), path):
        require(not p.is_symlink(), f'禁止符号链接 {p}')
    return path


def target(root, name):
    rel = Path(name)
    require(not rel.is_absolute() and rel.parts and name == rel.as_posix()
            and all(not s.startswith('.') for s in rel.parts)
            and (name in FILES or rel.parts[0] in FOLDERS), f'非法资源路径 {name}')
    p = safe(root / rel)
    require(not p.exists() or p.is_file(), f'不是常规文件 {p}')
    return p


def digest(p):
    if not p.exists():
        return None
    h = hashlib.sha256()
    with p.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def version(p):
    value = json.loads(p.read_text('utf8'))['version']
    require(re.fullmatch(r'[a-f0-9]{40}-[a-f0-9]{12}', value), f'无效的 IPA 指针 {p}')
    return value


def copy_file(src, dst, expected, mode, owner=None):
    safe(src)
    safe(dst)
    dst.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=dst.parent, delete=False, prefix='.r11f-') as stream:
        tmp = Path(stream.name)
        try:
            with src.open('rb') as reader:
                shutil.copyfileobj(reader, stream)
            stream.flush()
            require(digest(tmp) == expected, f'文件校验失败 {src}')
            if owner and os.geteuid() == 0:
                os.fchown(stream.fileno(), *owner)
            os.fchmod(stream.fileno(), mode)
            os.fsync(stream.fileno())
            os.replace(tmp, safe(dst))
        finally:
            tmp.unlink(missing_ok=True)


def plan(root):
    paths = [INDEX, 'search-worker.js', 'build-search.js']
    for name in paths:
        require(target(DIST, name).is_file(), '缺少 '+name)
    server = digest(target(root, INDEX))
    require(server in {'e16ff9b2de90377eb806710c5c00e6464857f85eb8d26f292de235a50ba26a72','bc08940da9ec8e045c180a53392655ce91dd847e7b27ae3d5a9f0891c6d86171','5c61ffe2bb6e77985ee70bff52a357aba57a7a39f22716c39ac0d8c3f4caf5cf',digest(target(DIST,INDEX))},
            '后端与原 R11f 版本不符，请先核查现有改动')
    require(digest(target(root,paths[1])) in {None,'0909c5d30140fb730f691c384026f27648a62efb79c9296e9acdae71a1414bee','8883e46861f07284e6f41a91d6208bdcc4485bfda6cb9e7aeedfef0a711c2848',digest(target(DIST,paths[1]))},'同名 worker 已存在且内容不同')
    require(digest(target(root, paths[2])) in {None,'bd68743967ff945c63b5028b447891877801c7f7fdbe0e5bf60909d69ed20577', digest(target(DIST, paths[2]))}, '同名索引构建程序已存在且内容不同')
    changes = []
    for name in sorted(paths, key=lambda n: (n == INDEX, n == POINTER, n)):
        src, dst = DIST / name, target(root, name)
        if name == POINTER:
            new = version(src)
            if dst.exists() and version(dst) not in {KNOWN, new}:
                print('保留线上其他版本 IPA 指针', version(dst))
                continue
        before, after = digest(dst), digest(src)
        if before == after:
            continue
        entry = dict(name=name, before=before, after=after)
        if before:
            st = dst.stat()
            entry.update(mode=stat.S_IMODE(st.st_mode) & 0o777, owner=[st.st_uid, st.st_gid])
        changes.append(entry)
    print('需写入', len(changes), '个文件，覆盖', sum(bool(x['before']) for x in changes), '个')
    return changes


def restore(root, saved, changes):
    tasks = []
    for row in changes:
        name = row['name']
        dst = target(root, name)
        current = digest(dst)
        if current == row['before']:
            continue
        if current != row['after'] and name == POINTER:
            print('保留发布后已变化的 IPA 指针')
            continue
        require(current == row['after'], f'文件已被其他任务修改，请人工核实 {name}')
        if row['before']:
            src = target(saved, name)
            require(digest(src) == row['before'], f'备份校验失败 {name}')
            tasks.append((row, src, dst))
    # 保留新加的静态资源，避免旧标签页请求资源失效。
    for row, src, dst in sorted(tasks, key=lambda t: t[0]['name'] == INDEX):
        copy_file(src, dst, row['before'], row['mode'], row['owner'])
    print('已恢复原文件', len(tasks), '个，保留新增且旧版不会加载的 worker 和索引构建文件')


def run(action, root, backup):
    private = backup / 'api-R11f-116'
    safe(private)
    manifest = safe(private / 'manifest.json')
    saved = safe(private / 'files')
    require(target(root, INDEX).is_file() and safe(root / 'bun').is_file() and safe(root/'scripts'/'online_tables.py').is_file(), '请核实 /app 对应的 API 运行目录')
    if action == 'rollback':
        doc = json.loads(manifest.read_text('utf8'))
        require(doc['root'] == str(root) and doc['release'] == 'R11f', '备份与网站不匹配')
        return restore(root, saved, doc['changes'])
    changes = plan(root)
    if not changes:
        return
    require(not private.exists(), f'备份已存在，请指定新路径 {private}')
    if action == 'plan':
        return
    backup.mkdir(mode=0o700, parents=True, exist_ok=True)
    private.mkdir(mode=0o700)
    for row in changes:
        if row['before']:
            name = row['name']
            copy_file(target(root, name), target(saved, name), row['before'], 0o600)
    with manifest.open('x', encoding='utf8') as f:
        json.dump(dict(root=str(root), release='R11f', changes=changes), f, ensure_ascii=False)
        f.flush()
        os.fsync(f.fileno())
    print('备份完成', private, flush=True)
    written = []
    try:
        for row in changes:
            name = row['name']
            dst = target(root, name)
            require(digest(dst) == row['before'], f'发布期间文件发生变化 {name}')
            written.append(row)
            src = target(DIST, name)
            owner = row.get('owner')
            if not owner:
                st = (root / INDEX).stat()
                owner = [st.st_uid, st.st_gid]
            copy_file(src, dst, row['after'], 0o644, owner)
        print('R11f API 程序写入完成，请重启对应服务后验收')
    except BaseException:
        restore(root, saved, written)
        raise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['plan', 'apply', 'rollback'])
    parser.add_argument('--root', required=True)
    parser.add_argument('--backup', required=True)
    args = parser.parse_args()
    root, backup = safe(args.root), safe(args.backup)
    require(root.is_dir() and root != Path('/'), '无效的站点根目录')
    for other in [backup, safe(DIST)]:
        require(root != other and root not in other.parents and other not in root.parents,
                '网站、发布包和备份目录必须独立，且备份必须在非公开目录中')
    fd = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        os.umask(0o022)
        run(args.action, root, backup)
    finally:
        os.close(fd)


if __name__ == '__main__':
    main()
