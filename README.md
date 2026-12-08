# 客語拼音 × AI Song Studio

客語拼音對照與歌曲創作靈感的純前端靜態網站。使用 HTML、CSS、原生 JavaScript 與 JSON，不需要後端、建置工具或付費 API Key。

## 核心功能

- 搜尋客語漢字、華語釋義、四縣腔／海陸腔拼音及英日近似音。
- 依五種生活分類篩選詞彙，切換腔調並複製拼音。
- 選擇歌曲主題、曲風與人聲，取得 Verse、Chorus、Bridge 創作提示。
- 點選推薦詞彙查看多腔拼音與近似音。
- 產生可編輯的 Suno／Udio 英文 Prompt，複製 Prompt 或完整創作靈感。

## 專案結構

- index.html
- css/style.css
- js/app.js
- data/hakka_data.json
- .gitignore
- README.md

## 本地開啟

由於網站透過 fetch() 載入 JSON，請使用本機 HTTP 伺服器，不要直接以 file:// 開啟。

在專案根目錄執行：

    python3 -m http.server 8000

然後前往 http://localhost:8000。也可使用 VS Code Live Server 外掛開啟 index.html。

## Render Static Site 部署

1. 將專案推送至 Git 儲存庫並在 Render 建立 Static Site。
2. 若檔案位於儲存庫根目錄，Root Directory 留空。
3. Build Command 留空；Publish Directory 設為 .
4. 建立網站並等待部署完成。

**線上部署網址：**（部署後填入）

## 拼音資料說明

拼音、例句及英語／日語近似音為介面示例和入門參考。近似音不是正式標音；正式教學或出版用途，請參照教育部客語辭典並向在地母語者確認腔調、聲調與用字。

## AI 協作開發紀錄

- 階段一：Gemini 進行需求拆解與規格設計。
- 階段二：Codex 完成前端程式撰寫。
