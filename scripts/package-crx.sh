#!/usr/bin/env bash
# 将 iNewTab 打包为可直接上传商店 / 解压加载的 ZIP（不再生成 CRX）。
#
# 用法：
#   bash scripts/package-crx.sh
#
# 说明：
#   - 产物输出到 dist/iNewTab-<版本>.zip（不再生成 .crx）。
#   - 仅打包运行时文件：manifest.json、background.js、newtab.html、dnr-homepage.json、js/、css/、assets/。
#   - 打包用 manifest 会去掉 "key" 字段。
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST="$ROOT/dist"
BUILD="$DIST/.build"
STAGE="$BUILD/iNewTab"

VERSION="$(python3 - "$ROOT/manifest.json" <<'PY'
import json, sys
print(json.load(open(sys.argv[1], encoding='utf-8'))['version'])
PY
)"

# 1. 组装干净的运行时目录（排除 preview / README / .vscode / _metadata / 脚本等）
rm -rf "$BUILD"
mkdir -p "$STAGE"
cd "$ROOT"
cp manifest.json background.js newtab.html dnr-homepage.json "$STAGE/"
cp -R js css assets "$STAGE/"
find "$STAGE" -name '.DS_Store' -delete

# 2. 打包用 manifest 去掉 "key" 字段
python3 - "$STAGE/manifest.json" <<'PY'
import json, sys
p = sys.argv[1]
m = json.load(open(p, encoding='utf-8'))
m.pop('key', None)
with open(p, 'w', encoding='utf-8') as f:
    json.dump(m, f, ensure_ascii=False, indent=2)
    f.write('\n')
PY
python3 -m json.tool "$STAGE/manifest.json" > /dev/null
node --check "$STAGE/background.js"
node --check "$STAGE/js/newtab.js"
node --check "$STAGE/js/newtab-focus-boot.js"
node --check "$STAGE/js/nav-data.js"

# 3. 生成 ZIP（manifest.json 位于压缩包根目录，可用于 Chrome Web Store / Edge 加载项上传）
mkdir -p "$DIST"
python3 - "$STAGE" "$DIST/iNewTab-${VERSION}.zip" <<'PY'
import os, sys, zipfile
src, out = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for base, dirs, files in os.walk(src):
        dirs.sort()
        for name in sorted(files):
            full = os.path.join(base, name)
            if name == '.DS_Store':
                continue
            z.write(full, os.path.relpath(full, src))
PY

# 4. 清理临时目录并打印结果
rm -rf "$BUILD"

echo "✓ 版本：v${VERSION}"
echo "✓ ZIP：dist/iNewTab-${VERSION}.zip（$(du -h "$DIST/iNewTab-${VERSION}.zip" | cut -f1 | tr -d ' ')）"
