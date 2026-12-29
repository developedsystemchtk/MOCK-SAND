<div align="center">

# 🚑 SAND Fleet Management

**Sansai Administration Network Drive · Fleet Management**

Vehicle management system for Sansai Hospital, Chiang Mai, Thailand (Health Region 1)<br>
Trip logs, vehicle inspections, repair requests, driver rosters and LINE notifications in one system

![Frontend](https://img.shields.io/badge/Frontend-HTML%20%7C%20CSS%20%7C%20JavaScript-E34F26?logo=html5&logoColor=white)
![Backend](https://img.shields.io/badge/Backend-Apps%20Script%20on%20Node.js-4285F4?logo=nodedotjs&logoColor=white)
![Database](https://img.shields.io/badge/Database-Supabase-3FCF8E?logo=supabase&logoColor=white)
![Hosting](https://img.shields.io/badge/Hosting-Vercel-000000?logo=vercel&logoColor=white)
![Notification](https://img.shields.io/badge/Notification-LINE%20(simulated)-06C755?logo=line&logoColor=white)

</div>

<details>
<summary>🇹🇭 ภาษาไทย</summary>

<br>

**[อ่านเอกสารฉบับภาษาไทย →](docs/README.th.md)**

</details>

> **Mock build for academic use.** All personal data is replaced with mock data. This repository runs the original `gas/Code.gs` on Vercel, with Supabase in place of Google Sheets.

---

## 🎨 SAND brand kit (mascot · icons · reminder widget)

![SAND](assets/sand/hero/hero-scene.webp)

| Part | Details |
|---|---|
| Uninspected vehicle widget | Bottom right of the **home and duty roster pages** · shown only before 10:00 (Thai time) · 56px round button that expands into a list · "Hide for today" · moves clear of existing UI · uses the existing `getStatusSummary` API |
| 12 icons | Menu cards, status cards and page headers |
| 4 mascot poses | Greeting (home) · sign-in (swap) · no data (empty state) · success (modal) |
| Animated WebP | `wave` hero · `loading` on all pages · `alert` widget (with `-still` versions for reduced motion) |
| View all | Open `brand.html` |

Files: `css/sand-brand.css`, `js/sand-brand.js`, `brand.html`, `assets/sand/`, `tools/slice_sheet.py`, `skills/sand-brand-kit/`

**Settings:** change the cut-off time and widget pages in `CFG` at the top of `js/sand-brand.js` (`cutoffMinutes`, `reminderPages`).<br>
**Rebuild assets from the sprite sheet:** `pip install pillow numpy opencv-python && python3 tools/slice_sheet.py`

---

## 📌 Overview

SAND replaces paper records. Drivers and managers can see vehicle status, mileage, refuelling and workload in real time, from a mobile browser, with no app to install.

| Aspect | Details |
|---|---|
| Users | Directors, deputy directors, drivers, administrative staff |
| Architecture | Static front end (Vercel) + API (`/api/gas`) |
| Database | Supabase (PostgreSQL) |
| Notifications | LINE Messaging API (simulated in this build) |

## ✨ Main features

### 🚗 Vehicle use and maintenance
- **Trip log** (`startmile.html`): start and end mileage, destination, refuelling, photos
- **Daily inspection** (`check.html`): vehicle condition report with photos
- **Repair requests** (`fixedcar.html`): report faults and track repair status
- **Mileage correction** (`editmile.html`): approval steps for edits and deletions, and detection of unusual mileage
- **Satisfaction survey** (`satisfaction.html`): feedback on vehicle use

### 🚨 EMS
- **EMS equipment check** (`EMScheck.html`): check and restock ambulance equipment
- **EMS dashboard** (`emsDashboard.html`): inspection overview, password protected (SHA-256)

### 📅 Duty roster and shift swaps
- **Duty roster** (`worktable.html`): monthly roster and daily job schedule
- **Driver shift swaps** (`swap.html`): request a swap, check conflicts on the server, approve or reject, and produce a memo and monthly summary (documents are not generated in this build)

### 📊 Overview and maps
- **Control panel** (`dashboard.html`): vehicle status and usage statistics
- **Route map** (`routemap.html`): routes drawn with Leaflet + OSRM, with location pins
- **Fuel station detection** from keywords in place names

### 💬 LINE integration (original system)
- Scheduled reports (vehicle inspection, daily job schedule at 07:30, weekly report)
- **Rich Menu** replies: vehicle status and my schedule
- Role-based access (admin / deputy director / driver) and a send history with a resend button (`linecontrol.html`)

## 🏗️ Architecture

```mermaid
flowchart LR
    U["👤 User<br/>(mobile / desktop)"] -->|HTTPS| FE["Vercel<br/>Static HTML + JS"]
    FE -->|"fetch /api/gas"| API["api/gas.js"]
    API --> RT["lib/runtime.js<br/>Apps Script emulator"]
    RT --> GAS["gas/Code.gs"]
    RT --> DB[("Supabase")]
```

**Design principles**
- `gas/Code.gs` is the API: `doGet` reads data and `doPost` saves it.
- The emulator loads tables into in-memory sheets, runs the code, then writes back only the changes.
- Columns are referenced by **header name**, not fixed position.
- API access is logged (action, IP, authorisation result).
- The server adds the API key itself, so `/api/gas` does not authenticate users.

## 🌐 Language support

- A **TH | EN** toggle appears on each page. `/en` and `/th` also set the language.
- English mode translates the interface and data values, shows CE dates and transliterates licence plates.
- Stored data stays in Thai. Monthly report windows and map tiles are not translated.

## 📁 Project structure

```
MOCK-SAND/
├── index.html · dashboard.html · startmile.html · check.html · editmile.html
├── fixedcar.html · EMScheck.html · emsDashboard.html · routemap.html
├── worktable.html · swap.html · satisfaction.html · qr-satisfaction.html
├── linecontrol.html · brand.html · credits.html     # web pages
├── manifest.webmanifest  # PWA
├── api/gas.js            # request handler
├── lib/                  # Apps Script emulator, sheet mapping, Supabase client
├── gas/Code.gs           # original backend, see gas/README.md
├── supabase/schema.sql   # database schema
├── css/ · js/            # styles and front-end scripts
├── i18n-src/             # translation sources
├── assets/               # images, mascot, icons, QR codes
├── docs/                 # documentation
├── tools/                # asset scripts (Python)
├── skills/               # sand-brand-kit
├── test/                 # tests
└── archive/legacy-gas/   # old Apps Script files, do not deploy
```

## 🚀 Installation

### 1) Database (Supabase)
Create a project and run [`supabase/schema.sql`](supabase/schema.sql). It creates the tables only, so load your own mock data. [`supabase/demo_media.sql`](supabase/demo_media.sql) adds sample photos to recent records.

### 2) Deploy (Vercel)
1. Import the repository (Framework preset: **Other**).
2. Add the environment variables:

   | Key | Description |
   |---|---|
   | `SUPABASE_URL` | Supabase project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | Secret key. Never put it in front-end code |
   | `SAND_API_KEY` | Optional internal key between the API and `Code.gs` |

3. Deploy and open `/en`.

### 3) Test locally
`npm test` (Node.js 20+, no database needed)

### Demo codes
Dashboard, EMS and admin: `sansai2569`

## 🗂️ Main data sheets

The backend keeps its Thai sheet names, which are mapped to Supabase tables.

| Sheet | Purpose |
|---|---|
| `ตารางเวร` / `ตารางเวรถัดไป` | Monthly driver roster (current / next) |
| `ตารางงาน` | Daily job assignments |
| `คำขอแลกเวร` | Shift swap requests and history |
| `LineUsers` | LINE recipients, roles, phone numbers |
| `LineSendLog` | LINE message history |

## 🔐 Security and PDPA

- The original system is designed for **internal use** by managers and drivers.
- Mileage edits and deletions require an admin code or approval.
- The EMS dashboard is protected by a SHA-256 hashed password.
- Personal data is used only for fleet management.
- This build has public demo codes, so **use mock data only**.
- **Never commit** real tokens or secrets.

## 🗺️ Route map on the vehicle card (index.html)

Tapping a vehicle **in use** shows the route from the hospital to the destination, with distance, estimated travel time, departure time, elapsed time, estimated arrival and driver.

- Destination coordinates come from the `Locations` sheet, pinned on `routemap.html`. Unpinned destinations have no route, only a Google Maps button.
- Road routes come from OSRM and map tiles from OpenStreetMap. No API key is needed.
- Travel time is an estimate. The system has no GPS tracking.
- Code: `js/route-card.js`, `css/route-card.css`

## 📄 Monthly report (PDF)

In the original system, the dashboard builds an A4 PDF summarising trips, distance, fuel, vehicles, drivers, destinations, inspections and satisfaction, compares it with the previous month, and saves it to Google Drive.

The mock build stores these PDFs in the Supabase table `sand_reports` (`lib/reports.js`). Code: `js/monthly-report.js`, `js/monthly-gis.js`, `css/monthly-report.css`

## 🧪 Mock data

Modelled on usage from 30 May to 13 December 2026: 10 vehicles, about 2,100 trips, about 1,350 inspections and 600 EMS rows. Names, plates, phone numbers, LINE IDs, IP addresses and admin codes were replaced.

Also in this build: LINE and email are not sent, new uploads are not stored (request limit about 4.5 MB) and scheduled triggers do not run.

## 📈 Usage statistics

Pages include a visitor counter from SAND Office Tools, which uses no cookies and stores no IP addresses.

```html
<script defer src="https://sandtools.vercel.app/t.js" data-site="prnskn2arc"></script>
```

## 🛠️ Technology

Vercel · Node.js · Supabase · Google Apps Script code · HTML5 · CSS3 · Vanilla JavaScript · Leaflet · OSRM · LINE Messaging API

## 👥 Credits

**Chanthakon Chikan (นายจันทกรณ์ จีกัน)**<br>
Public Health Technical Officer, Professional Level<br>
Service Quality and Standards Development Group<br>
Sansai Hospital, Chiang Mai<br>
Tel. +66 53 921 199 ext. 168

## 📄 License

Released under the [MIT License](LICENSE). Copyright © 2026 Chanthakon Chikan

---

<div align="center">
<sub>© 2026 Chanthakon Chikan · Sansai Hospital · <a href="LICENSE">MIT License</a></sub>
</div>
