[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/kusomiw7/letter-market-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/kusomiw7/letter-market-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An entry for the make.fun bounty [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) — a word game where letters are stocks: buy low, spell long, sell high.

# Letter Market — 字母市場

**Twist 一句話：字母是股票：低買高賣，拼出越長的字賺越多。**

文字遊戲 × 即時市場：26 個字母各有即時漲跌的價格，玩家用錢買字母拼字，拼出的字按字母價值＋長度加成賣出，賺差價。不是 Wordle 換皮——價格板就是棋盤。

## 規則

1. **買字母**：點價格板或按鍵盤 A–Z 買進字母，每個字母都有即時價格，錢從錢包扣。常用字母便宜（E、A、I、O 只要 $1），稀有字母貴（Q、Z 要 $11）。
2. **拼字賣出**：點架上的字母放進單字，拼出英文單字後按 SELL 賣出。賣價 = 字母價值總和 × 長度加成（3 字母 0.7×、4 字母 1.0×、5 字母 1.3×、6+ 字母 1.6×）。單字必須在內建字典裡（1,088 個常用字）。
3. **價格每回合變**：每回合 60 秒，共 5 回合；回合結束價格重洗（每字母 ±30%），沒用掉的字母留著。連續拼對加 streak，3 連對以上賣價 +10%。

起始資金 $100，結算看 5 回合結束時的錢包總額。結算畫面顯示總盈利、最佳單字、最高連對。

## 操作

- **滑鼠**：點價格板買字母 → 點架上字母拼字 → 點 SELL 賣出；點單字裡的字母可退回架上。
- **鍵盤**：A–Z 買字母，Enter 賣出，Backspace 退回最後一個字母，Esc 清空單字。
- 錯誤都有清楚提示：不是單字會說「不是單字，streak 歸零」；錢不夠會說要多少、錢包剩多少。

## 技術

- `game/index.html` 單一檔案，內嵌 CSS/JS，零外部依賴、零網路請求，桌面 Chrome 離線可玩。
- `?seed=N` 固定價格隨機種子；`?shot=start|play|end` 供截圖 staging（開始／進行中／結算三個真實畫面）。
- `main.ts` 照 kit starter 寫法，用 `vendor/makefun-game.ts` 交 `game/`＋`screenshots/`＋`dossier.json`。
