# 夜奔：南京復興

第一人稱 3D 跑酷逃脫遊戲，玩法像鬼抓人。午夜的台北中山區，黑衣人一路追你：翻過老公寓的鐵皮屋頂、衝進招牌窄巷、甩掉遼寧街夜市的埋伏，爬上文湖線高架衝到中山國中站，最後在跨年夜的玻璃大樓之間牆跑、搭滑索衝向煙火。

**直接玩：** https://noobtw11-sketch.github.io/night-run/

**下載 App：**

- **Android：** 到 [Releases](https://github.com/noobtw11-sketch/night-run/releases/latest) 下載 `night-run.apk`，在手機上打開安裝。第一次會問要不要允許「安裝未知應用程式」，選允許即可。也可以直接點 [最新版 APK](https://github.com/noobtw11-sketch/night-run/releases/latest/download/night-run.apk)。
- **任何手機或電腦：** 用瀏覽器打開上面的網址。Android Chrome 會出現「安裝成 App」按鈕；iPhone 用 Safari 的分享鈕選「加入主畫面」。裝好後離線也能玩。

## 路段

| 路段 | 場景 | 重點 |
|---|---|---|
| ① 頂樓加蓋 | 老公寓屋頂、水塔、太陽能熱水器 | 跳樓距、滑鏟過看板、爬鐵皮屋、落地翻滾 |
| ② 招牌窄巷 | 南京東路巷弄、直式招牌 | 從屋頂翻滾下來、貼牆跑過施工坑、爬圍牆 |
| ③ 遼寧街夜市 | 攤販、燈籠、人潮 | 翻推車、閃路人、慢動作閃埋伏 |
| ④ 文湖線高架 | 南京復興站 → 中山國中站 | **沒有教學提示**。進站有兩條路：左邊 3 號出口樓梯，或踩計程車爬上騎樓頂、跳上鐵窗、撞破玻璃衝進大廳。翻過閘門、衝上手扶梯，再閃子彈、躲開背後開來的列車，或從電箱跳上車頂搭一段 |
| ⑤ 大樓天台 | 跨年夜的商場屋頂、玻璃大樓、空橋 | **沒有教學提示**。走維修步道、在兩棟大樓之間牆跑、爬上頂樓，最後跳上滑索衝向煙火 |
| ⑥ 松山機場 | 民權東路 → 停機坪 → 航廈屋頂 | **沒有教學提示**。翻過公車亭、走天橋過民權東路、翻機場圍籬、從飛機肚子底下衝過去，看著客機起飛，爬上空橋跑到航廈屋頂 |

①～③ 有教學提示，④～⑥ 只剩危險警告，考你前面學會的動作。

右上角是臺北市小地圖：藍線是跑過的路、紅點是追你的人、方塊是列車。點一下會放大成全市，顯示接下來順時針環臺北的路線：松山機場 → 內湖 → 南港 → 松山 → 信義 → 文山 → 大安 → 中正 → 萬華 → 大同 → 士林 → 北投 → 中山 → 回到松山機場（製作中）。

列車快來時，畫面上方會出現提示，告訴你列車從哪個方向、哪條軌道、還有多遠。

## 操作

| 動作 | 手機 | 鍵盤 |
|---|---|---|
| 跳、攀爬、蹬牆跳 | 上滑或點一下 | 空白鍵／↑ |
| 滑鏟（空中按＝落地翻滾） | 下滑 | ↓／Shift |
| 左右移動 | 按住左右拖 | ←→／A D |
| 側身閃（閃子彈） | 左右快滑 | Z／X，或連按 ←→ |
| 回頭看 | 「回頭」按鈕 | Q |

會自動往前跑。碰到矮牆自動翻越，在窄巷或隔音牆旁跳起來會自動貼牆跑。聽到背後「嗶嗶」瞄準聲就準備側閃，中三槍就倒地。

## 在自己電腦上跑

因為用了 ES module，要用本機伺服器開，不能直接雙擊 `index.html`：

```bash
python3 -m http.server 8000
# 打開 http://localhost:8000
```

## 放上 GitHub Pages

repo 的 Settings → Pages → Source 選「Deploy from a branch」，分支選 `main`、資料夾選 `/ (root)`，存檔後約一分鐘就有網址。three.js 已經放在 `vendor/` 裡，不靠外部 CDN。

## 檔案

```
index.html          介面、選單、HUD
src/core.js         關卡、物理、追擊者、子彈、列車（不依賴 three.js，可單獨測試）
src/game.js         3D 畫面、音效、操作
map/taipei.png      小地圖用的臺北市行政區底圖
map/meta.json       小地圖的路線、文湖線、各區位置與環臺北順序
vendor/three.module.js   three.js r160（MIT 授權，見 vendor/three.LICENSE）
tests/run.js        自動通關測試
manifest.webmanifest, sw.js, icons/   安裝成 App、離線遊玩
android/            Android App（全螢幕 WebView 包住遊戲，離線可玩）
.github/workflows/android.yml   每次推上 main 就自動跑測試、打包 APK、發到 Releases
```

`android/app/nightrun.keystore` 是這個 App 專用的簽章（密碼寫在 `android/app/build.gradle`），讓新版可以直接覆蓋安裝。它跟你的其他帳號或金鑰無關；如果之後要上架 Google Play，請另外產生一把不公開的金鑰。

## 測試

```bash
node tests/run.js
```

用腳本機器人照固定時機跑完整條路線，檢查能通關、反應慢 0.8 秒也能過、能跳上列車，以及沒貼牆跑、站在列車軌道上、不跳滑索等犯錯情況會正確失敗。GitHub Actions 每次打包前也會先跑這個測試。

## 授權

three.js © three.js authors，MIT License。
