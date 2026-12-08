# 客語拼音 × AI Song Studio

結合「客語多國語拼音對照」、「教育部《臺灣客家語常用詞辭典》15,400+ 詞彙搜尋」與「AI 歌曲創作靈感產生器」的純前端互動網頁。採用原生 HTML5 / CSS3 / ES6+ JavaScript 與結構化 JSON，無須後端與外部 API Key 即可直接部署於 **GitHub Pages** 或 **Render Static Site**。

## 核心功能
- **15,465 筆客語詞彙即時搜尋**：保留 36 筆高頻多語精選詞彙（含英／日近似音），並完整整合教育部《臺灣客家語常用詞辭典》15,429 筆四縣／海陸腔詞目，支援漢字、華語釋義與免打聲調拼音搜尋與分頁載入。
- **教育部客語拼音系統總覽**：可展開查閱 21 聲母（含四縣 17 音與海陸 4 捲舌音）、鼻音與入聲韻尾規則，以及四縣／海陸聲調對照表。
- **歌曲靈感工作室與 AI Prompt**：選擇創作主題、音樂曲風與人聲設定，產出 Verse / Chorus / Bridge 段落建議、客語副歌示範句與一鍵複製的英文 AI 音樂生成 Prompt。

## 專案結構
- `index.html`：主頁面與語意化雙模組結構
- `css/style.css`：客庄藍染與山林茶韻配色系統、RWD 響應式排版
- `js/app.js`：資料載入、非同步完整辭典合併、免聲調搜尋排序、分頁渲染與剪貼簿邏輯
- `data/hakka_data.json`：36 筆精選多語詞彙、21 聲母／韻母／聲調規則、5 種主題與 5 種曲風模板
- `data/hakka_dict_full.json`：由 `dict-hakka.json` 轉換而成的 15,429 筆教育部客語辭典精簡詞庫

## 直接丟上 GitHub 就能用嗎？
**可以！** 因為本專案是純前端靜態網頁（HTML / CSS / JS / JSON），只要把整個資料夾內容上傳到 GitHub 公開儲存庫，即可透過以下任一方式免費上線：
1. **GitHub Pages**：到儲存庫的 **Settings → Pages → Source** 選擇 `Deploy from a branch`（`main` / `/ (root)`），儲存後約 1 分鐘即可取得公開網址。
2. **Render Static Site**：於 Render 點選 **New + → Static Site** 連結該儲存庫，**Build Command** 留空，**Publish Directory** 設為 `.` 即可部署。

## 本地測試方式
```bash
python -m http.server 8000
```
接著於瀏覽器開啟 `http://localhost:8000`。
