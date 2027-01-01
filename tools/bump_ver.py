#!/usr/bin/env python3
"""每次要推新版之前跑一次：更新 src/ver.js 的版本號（臺北時間），遊戲會拿它跟線上的比，不一樣就跳出「有新版本，點這裡更新」。
用法：python3 tools/bump_ver.py "這次改了什麼" ["還有什麼"...]"""
import datetime, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8)))
ver = {'v': now.strftime('%Y.%m.%d-%H%M%S'), 'notes': sys.argv[1:]}
with open(os.path.join(ROOT, 'src/ver.js'), 'w', encoding='utf-8') as f:
    f.write('/* 版本號：tools/bump_ver.py 產生，遊戲用來判斷有沒有新版 */\nwindow.NR_VER=' + json.dumps(ver, ensure_ascii=False) + ';\n')
print(ver['v'])
