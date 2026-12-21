#!/usr/bin/env bash
# 将 iNewTab 打包为带签名的 CRX3 与可直接上传商店的 ZIP。
#
# 用法：
#   bash scripts/package-crx.sh
#
# 说明：
#   - 产物输出到 dist/iNewTab-<版本>.crx（以及同版本 .zip）。
#   - 仅打包运行时文件：manifest.json、background.js、newtab.html、dnr-homepage.json、js/、css/、assets/。
#   - 打包用 manifest 会去掉 "key" 字段（源码中的固定 key 无对应私钥，保留会与 CRX 签名公钥不一致）；
#     CRX 的扩展 ID 由签名私钥决定。
#   - 签名私钥保存在 keys/inewtab-signing-key.pem，后续版本升级必须使用同一把密钥才能保持扩展 ID 不变，
#     请妥善备份，切勿泄露或提交到代码仓库。
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
KEY="$ROOT/keys/inewtab-signing-key.pem"
DIST="$ROOT/dist"
BUILD="$DIST/.build"
STAGE="$BUILD/iNewTab"

VERSION="$(python3 - "$ROOT/manifest.json" <<'PY'
import json, sys
print(json.load(open(sys.argv[1], encoding='utf-8'))['version'])
PY
)"

# 1. 查找可用于打包的 Chromium / Chrome 可执行文件
CHROME="${CHROME_BIN:-}"
if [ -z "$CHROME" ]; then
  for candidate in \
    "/Applications/Chromium.app/Contents/MacOS/Chromium" \
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" \
    "/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary"; do
    if [ -x "$candidate" ]; then CHROME="$candidate"; break; fi
  done
fi
if [ -z "$CHROME" ] || [ ! -x "$CHROME" ]; then
  echo "未找到 Chromium / Chrome 可执行文件，请通过 CHROME_BIN 指定。" >&2
  exit 1
fi

# 2. 准备签名私钥（不存在则首次生成）
if [ ! -f "$KEY" ]; then
  mkdir -p "$(dirname "$KEY")"
  (umask 077 && openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$KEY")
  echo "已生成新的签名私钥：$KEY（请妥善备份，后续升级沿用同一把密钥）"
fi
chmod 600 "$KEY"

# 3. 组装干净的运行时目录（排除 preview / README / .vscode / _metadata / 脚本等）
rm -rf "$BUILD"
mkdir -p "$STAGE"
cd "$ROOT"
cp manifest.json background.js newtab.html dnr-homepage.json "$STAGE/"
cp -R js css assets "$STAGE/"
find "$STAGE" -name '.DS_Store' -delete

# 4. 打包用 manifest 去掉 "key" 字段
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

# 5. 调用浏览器内置的扩展打包器生成 CRX3
"$CHROME" --no-sandbox --pack-extension="$STAGE" --pack-extension-key="$KEY" > "$BUILD/pack.log" 2>&1 || true
if [ ! -s "$BUILD/iNewTab.crx" ]; then
  echo "CRX 打包失败，浏览器输出如下：" >&2
  cat "$BUILD/pack.log" >&2
  exit 1
fi
mkdir -p "$DIST"
rm -f "$DIST/iNewTab-${VERSION}.crx" "$DIST/iNewTab-${VERSION}.zip"
mv "$BUILD/iNewTab.crx" "$DIST/iNewTab-${VERSION}.crx"
chmod 644 "$DIST/iNewTab-${VERSION}.crx"

# 6. 生成 ZIP（manifest.json 位于压缩包根目录，可用于 Chrome Web Store / Edge 加载项上传）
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

# 7. 清理临时目录并打印结果
rm -rf "$BUILD"

EXT_ID="$(openssl pkey -in "$KEY" -pubout -outform DER 2>/dev/null | python3 -c "
import hashlib, sys
h = hashlib.sha256(sys.stdin.buffer.read()).digest()[:16]
print(''.join(chr(ord('a') + (b >> 4)) + chr(ord('a') + (b & 15)) for b in h))
")"

echo "✓ 版本：v${VERSION}"
echo "✓ 扩展 ID（由签名密钥决定）：${EXT_ID}"
echo "✓ CRX：dist/iNewTab-${VERSION}.crx（$(du -h "$DIST/iNewTab-${VERSION}.crx" | cut -f1 | tr -d ' ')）"
echo "✓ ZIP：dist/iNewTab-${VERSION}.zip（$(du -h "$DIST/iNewTab-${VERSION}.zip" | cut -f1 | tr -d ' ')）"
