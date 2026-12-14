# Chordroom · 和弦練習室

這是一個可安裝到手機主畫面的離線網頁應用程式（PWA）。不需 npm、後端、API 金鑰或第三方 CDN。示範曲《暮色列車》已包含在專案中。

## 放上 GitHub Pages

1. 解壓縮。用電腦開啟 [GitHub 新增儲存庫](https://github.com/new)，名稱可填 chordroom。使用免費帳號時可選 Public。公開儲存庫的程式和放進去的檔案都可以被別人讀取。
2. 在新儲存庫按 uploading an existing file，或選 Add file → Upload files。把解壓後的檔案直接放進根目錄，按 Commit changes。打開儲存庫時應該直接看見 index.html 和 sw.js。請勿上傳 ZIP 或多包一層資料夾。兩個隱藏檔 .nojekyll 和 .gitignore 也可一起上傳。
3. 進入 Settings → Pages → Build and deployment。Source 選 Deploy from a branch，分支選 main，資料夾選 / (root)，按 Save。若主分支叫其他名字，選實際的主分支。
4. 等部署完成，從 Settings → Pages 點 Visit site。若帳號為 cyan、儲存庫為 chordroom，網址通常是 https://cyan.github.io/chordroom/ 。所有檔案都使用相對路徑。
5. 連網開啟一次，按頂端的書架圖示進入「本機曲庫」，確認看見「已可離線使用」。若仍在準備，請保持連線。只有將音樂匯入應用程式才會放入本機曲庫。

請把自己的音檔、封面、JSON 和 .chordroom 備份留在私人裝置。不要提交到公開儲存庫。GitHub Pages 只需要程式和內建示範素材。使用同一 GitHub Pages 網域的其他專案可能共用瀏覽器來源權限，請只在信任的網域上保存私人資料。

## iPhone 與 iPad

1. 用 Safari 開啟已部署網址，點分享 → 加入主畫面。若有「打開為網頁 App」選項，請開啟。
2. 從主畫面的 Chordroom 圖示連網啟動一次，開啟本機曲庫，等它顯示「已可離線使用」，再開始匯入音樂。Safari 分頁與主畫面 App 的資料可能分開，請固定用同一入口。
3. 先匯入一首短歌測試。等「已存入本機曲庫」出現，再關閉 App。開飛航模式，從主畫面重開並播放。若原始音檔在 iCloud，匯入前先下載至裝置。
4. 之後可直接從曲庫切歌。程式會開啟上次的歌曲，不會自動播放。同一首歌再次匯入會建立獨立副本。

桌面可直接在瀏覽器使用。Chrome 或 Edge 若顯示安裝按鈕，也可安裝到桌面。不要使用無痕模式長期保存歌曲。

## 備份、換機及舊版搬移

- **含音訊的單曲備份**　先開啟要備份的歌曲 → 本機曲庫 → 備份目前歌曲，將 .chordroom 檔存至另一個安全位置。每首歌分別備份。內含原始音檔、歌名、封面、作者、專輯、演奏者、詞曲作者、備註、調性、BPM、拍號、首拍、歌詞及樂器軌標註。檔案未加密。還原時選本機曲庫 → 還原備份 → 加入曲庫，會建立新副本。示範曲可以匯出 JSON。
- **舊版網站搬移**　在舊網址開啟原來編輯的歌曲，從右上角選單匯出譜面 JSON。到新版匯入同一份原始音檔，等測速完成，從右上角選單載入該 JSON。核對後再做含音檔的備份。不同網址之間不會自動搬移資料。
- **資料安全**　音訊與標註保存在目前瀏覽器的 IndexedDB。主題及上次曲目識別碼使用 localStorage。程式會在支援時請求持久儲存，瀏覽器可以拒絕。裝置空間不足、清除網站資料、移除 App 或更換網域及路徑，都可能使原有資料無法存取。沒有雲端同步，請保留原始音檔與獨立備份。若儲存失敗，請在離開頁面前備份目前歌曲。

## 使用

- 上方 BPM 是原曲速度，可自動估算或手動敲拍。若偵測為半速或雙倍，可自行校正。長於 20 分鐘或大於 160 MB 的音檔略過自動測速。播放格式取決於裝置，建議先試 MP3。
- 下方 BPM 是練習速度。滑動尺規、按加減或點數字輸入，按「原速」復原。練習速度不寫入譜面。
- 點拍格跳播。切換「編輯」後點格子，可輸入和弦與歌詞。「＋」可建立樂器標註軌，各軌共用音訊。
- 匯入詞譜可選純歌詞、和弦進行、LRC，或方括號格式。每行一小節，例如 `[C]沿著[Am]暮色`。以斜線指定拍格，例如 `[F]風/吹/[G/B]過/來`。

## 開發與更新

在解壓目錄執行 `python3 -m http.server 8000`，以 http://localhost:8000/ 開啟。直接雙擊 index.html 無法安裝離線服務。正式部署需 HTTPS。

| 檔案 | 用途 |
| --- | --- |
| index.html、extra.css | 介面和主題 |
| app.js、tempo.js | 譜面、音訊播放、BPM 分析 |
| library.js | 本機音檔、曲庫、備份與離線狀態 |
| sw.js | 離線快取、示範音訊分段請求 |
| manifest.webmanifest、圖示 | 安裝設定和主畫面圖示 |

每次更新程式請遞增 sw.js 的 VERSION，若新增執行時資源也請加入 assets。提交至原來分支後連網開啟一次，完全關閉該網站的所有分頁和主畫面 App，再重開。更新只替換程式快取。保留原儲存庫名稱、網址路徑與資料庫格式。請勿用清除網站資料的方式更新。

測試使用 Chromium。停止預覽伺服器後，已檢查重新載入、匯入 MP3、修改專輯資訊、重開還原、播放以及單曲備份還原。尚未在實體 iPhone 或你的 GitHub Pages 網域驗證。

[GitHub Pages 設定](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Apple 安裝說明](https://support.apple.com/zh-tw/guide/iphone/iphea86e5236/ios) · [瀏覽器儲存空間說明](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
