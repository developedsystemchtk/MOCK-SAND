<div align="center">

# 🚑 SAND Fleet Management (Mock)

**Sansai Administration Network Drive**

Vehicle management for Sansai Hospital, Chiang Mai, Thailand.<br>
A demonstration build for academic use, running on **mock data**.

</div>

<details>
<summary>🇹🇭 ภาษาไทย</summary>

<br>

ระบบบริหารยานพาหนะ โรงพยาบาลสันทราย เวอร์ชันข้อมูลจำลองสำหรับงานวิชาการ

**[อ่านเอกสารฉบับภาษาไทย →](docs/README.th.md)**

</details>

![SAND mascot and fleet](assets/sand/hero/hero-scene.webp)

## The problem

Vehicle use was recorded on paper. Drivers and managers had no shared, current view of vehicle status, mileage, refuelling or workload.

## The solution

SAND is a mobile web app that needs no installation. It covers:

| Area | What it does | Pages |
|---|---|---|
| Trips | Start and end mileage, destination, fuel, photos | `startmile.html` |
| Safety | Daily vehicle inspection, repair requests | `check.html`, `fixedcar.html` |
| EMS | Ambulance equipment checks and dashboard | `EMScheck.html`, `emsDashboard.html` |
| Data quality | Mileage correction with approval | `editmile.html` |
| Staffing | Duty roster and shift swaps | `worktable.html`, `swap.html` |
| Oversight | Vehicle status, statistics, route map | `dashboard.html`, `routemap.html` |
| Communication | LINE notifications (simulated in this build) | `linecontrol.html` |
| Feedback | Satisfaction survey with QR codes | `satisfaction.html`, `qr-satisfaction.html` |

## Solution design

The original system runs on Google Apps Script and Google Sheets. This build runs the **same backend file, `gas/Code.gs`**, on Vercel, with Supabase in place of Sheets.

```mermaid
flowchart LR
    U["Browser<br/>(mobile / desktop)"] --> FE["Static HTML + JS<br/>on Vercel"]
    FE -->|"/api/gas"| API["api/gas.js"]
    API --> RT["lib/runtime.js<br/>Apps Script emulator"]
    RT --> CODE["gas/Code.gs<br/>business logic"]
    RT --> MAP["lib/sheetmap.js<br/>sheet to table mapping"]
    MAP --> DB[("Supabase<br/>PostgreSQL")]
```

Each API request follows three steps:

1. **Load:** read the mapped Supabase tables into in-memory sheets.
2. **Run:** execute `doGet` or `doPost` synchronously, as Apps Script would.
3. **Flush:** compare with the loaded snapshot and write only the changes back.

### Key decisions

| Decision | Benefit | Trade-off |
|---|---|---|
| Emulate Apps Script instead of rewriting the backend | Business logic matches the original system | Tables are loaded on each request, which limits scale |
| Keep the Supabase secret key on the server | The browser never accesses the database directly | All data access goes through `/api/gas` |
| Translate in the display layer | Stored data and logic stay in Thai | The dictionary must be updated when UI text changes |
| Set the timezone to `Asia/Bangkok` | Dates match Apps Script behaviour | The deployment assumes Thai local time |

## Quick start

**Run the tests** (Node.js 20+, no network or database needed):

```bash
git clone https://github.com/developedsystemchtk/MOCK-SAND.git
cd MOCK-SAND
npm test
```

**Deploy:**

1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql). This creates the tables; load your own mock data.
2. Import the repository into Vercel (Framework preset: **Other**).
3. Add the environment variables:

   | Variable | Value |
   |---|---|
   | `SUPABASE_URL` | Your Supabase project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | Secret key from Supabase → Settings → API Keys |
   | `SAND_API_KEY` | Optional internal key used between the API and `Code.gs` |

4. Deploy, then open `/en` for English or `/th` for Thai.

## Demo access

| Use | Code |
|---|---|
| Dashboard and EMS dashboard | `sansai2569` |
| Admin (mileage and roster edits) | `sansai2569` |

> ⚠️ These codes are public and `/api/gas` does not authenticate users. Use this build with mock data only.

## Mock data

The dataset is modelled on usage patterns from 30 May to 13 December 2026. Names, licence plates, phone numbers, LINE IDs, IP addresses and admin codes were replaced.

It includes 10 vehicles, about 2,100 trips, about 1,350 inspections, 600 EMS rows, duty rosters for December 2026 and January 2027, and 4,000 access log entries.

## Language support

- A **TH | EN** toggle appears on each page, and the choice is remembered.
- English mode translates the interface and data values, shows CE dates and transliterates Thai licence plates.
- Monthly report windows and map tiles are not translated.
- The translator is `js/i18n.js`; its sources are in `i18n-src/`.

## Limitations

- LINE messages and email are not sent.
- Uploaded photos are not stored; links are placeholders. Request bodies are limited to about 4.5 MB.
- Monthly PDF reports and scheduled triggers do not work.

## Project structure

```
├── *.html          # web pages
├── api/gas.js      # request handler
├── lib/            # Apps Script emulator, sheet mapping, Supabase client
├── gas/            # original backend (Code.gs)
├── supabase/       # database schema
├── js/ · css/      # front-end scripts and styles
├── assets/         # images, mascot, icons, QR codes
├── i18n-src/       # translation sources
├── test/           # tests
└── docs/           # documentation
```

## Credits

**Chanthakon Chikan (จันทกรณ์ จีกัน)**<br>
Public Health Technical Officer, Professional Level<br>
Service Quality and Standards Development Group, Sansai Hospital, Chiang Mai<br>
Tel. +66 53 921 199 ext. 168

## License

[MIT License](LICENSE), Copyright © 2026 Chanthakon Chikan
