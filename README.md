# LibraryPulse HK · 香港公共圖書館實況通

**Live workstation and seat availability across Hong Kong Public Libraries — one page, no login.**
**全港公共圖書館即時座位同電腦空位，一頁睇齊，唔使登入。**

🔗 Live: <https://librarypulse-hk.vercel.app>

---

## What it does · 做咩

| 中文 | English |
| --- | --- |
| 由康文署香港公共圖書館官方實時 API 直接讀取每間圖書館、每個座位組別（電腦資訊中心、多媒體資料圖書館、兒童圖書館……）嘅剩餘可用機位。 | Reads each library's remaining bookable workstations per group (Computer Information Centre, Multimedia Library, Children's Library …) straight from the official LCSD Hong Kong Public Libraries live API. |
| 18 區篩選膠囊、關鍵字搜尋（館名／分區／地址／館號）、「只睇開館中」、「即刻有空位」、只看收藏。 | 18 district pills, keyword search over name/district/address/code, plus “Open now”, “Seats free” and “Saved only” filters. |
| 時段切換：康文署只發佈「目前」同「下一節」嘅數字，介面照實顯示，唔會砌一個假嘅全日時間表。 | Session switcher for exactly the sessions HKPL publishes (current + next) — no invented all-day timetable. |
| 每間館一張「借書卡」：開館／休館徽章、逐組空位同微立體格仔、今日時段、地址、電話、電郵、Google Maps 導航、星號收藏（`localStorage`）。 | A library-checkout-card per branch: open/closed badge, per-group free seats with bevelled brick meters, today's sessions, address, phone, email, Maps directions, and a star favourite saved in `localStorage`. |
| 質感機械翻頁溫書計時（15／25／50 分鐘或自訂），Web Audio 柔和翻頁聲，完成一節就喺你揀嘅借書卡蓋上復古 **CHECKED** 印章。 | A skeuomorphic split-flap study timer (15/25/50 min or custom) with soft Web Audio flip clicks; finishing a session stamps a vintage **CHECKED** seal on the library card you picked. |
| 中／英切換、每 3 分鐘自動更新、即時重新整理；`1440×900`、`980×1400`、`390×844` 三個視口零水平溢出。 | Chinese/English switch, 3-minute auto refresh, manual refresh; zero horizontal overflow at 1440×900, 980×1400 and 390×844. |

## Data source · 資料來源

Official LCSD open API (no key required):

```
https://sls.hkpl.gov.hk/api/cfm-admin-service/open-api/library/selectLibraryPageInfoForPSI?language=zh-HK
https://sls.hkpl.gov.hk/api/cfm-admin-service/open-api/library/selectLibraryPageInfoForPSI?language=en-US
```

* `GET /api/libraries?lang=zh-HK|en-US` — normalised JSON, cached 180 s
  (`s-maxage=180, stale-while-revalidate=600`), served from Vercel `hkg1`.
* Upstream `sessionList` carries **the current and next session only** (typically two hourly
  slots). The UI shows exactly those slots and says so in the session bar.
* Upstream publishes the **remaining** `availableWktNumber` per group, not the group's total
  capacity. The brick meters therefore represent the free seats themselves (capped at 12 with a
  `+n` badge), never a made-up percentage.
* The API reports the **30 libraries that lend out workstations**; the other districts' branches
  are shown as `0` in the district pills instead of being hidden, so the gaps stay visible.

## Stack

Next.js 15 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 3 + hand-written CSS
for the paper/brass skeuomorphism · Vitest · Playwright.

## Develop

```bash
npm install
npm run dev          # http://localhost:3000
npm run typecheck    # tsc --noEmit
npm run lint
npm test             # Vitest unit tests (data normalisation, filtering, sessions)
npm run build && npm run start
npm run test:e2e     # Playwright: 1440×900, 980×1400, 390×844
```

## Deploy

`vercel.json` pins the app and its API route to the Hong Kong region:

```json
{ "regions": ["hkg1"], "functions": { "src/app/api/**/route.ts": { "regions": ["hkg1"] } } }
```

Push to `main` on `github.com/jackyson123/librarypulse-hk`; Vercel deploys automatically.

## Notes · 注意

* Unofficial tool. Figures are indicative — book a workstation through the LCSD website.
* 非官方工具，資料只供參考；預約請以康文署網站為準。
* Hong Kong timestamps are formatted by shifting the epoch to +08:00 so the server and the
  browser always agree (the app has no DST and avoids ICU locale drift during hydration).

## License

MIT © 2026 Jacky
