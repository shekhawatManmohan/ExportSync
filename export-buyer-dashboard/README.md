# ExportSync — Export Buyer Discovery & Outreach Dashboard

A modular, zero-dependency multi-file dashboard built from the export workflow covered in **"API EXPORT & MANUAL EXPORT TRICKS TO GET BUYERS IN DIFFERENT COUNTRIES"**.

## Folder Structure

```text
export-buyer-dashboard/
├── index.html               # Semantic HTML shell & 4 modular workspace views
├── README.md                # Documentation & setup guide
├── css/
│   ├── reset.css            # Base reset & CSS custom properties (design tokens)
│   ├── layout.css           # Sidebar, sticky topbar, responsive grids
│   └── components.css       # Cards, tables, badges, charts, modal & toast styles
├── js/
│   ├── data.js              # US geographic hierarchy, sample leads & localStorage store
│   ├── modules.js           # Discovery simulator, Email Validator, AI Classifier, Deduplicator, CSV I/O
│   ├── charts.js            # Zero-dependency Horizontal Bar & SVG Donut charts
│   ├── outreach.js          # Template merge engine & 5-point Anti-Spam Guardrails
│   └── app.js               # Main UI state controller & DOM event handlers
└── assets/
    └── sample-leads.csv     # Ready-to-import CSV to test lead ingestion
```

## How to Run Locally

1. Unzip `export-buyer-dashboard.zip`.
2. Open `index.html` directly in any modern browser (Chrome, Edge, Firefox) — **no build tools, server, or internet connection required**.
3. Alternatively, open the folder in VS Code and launch with **Live Server**.

## Core Modules Included

1. **Overview & Geo Analytics**: Country (USA) -> State -> City narrow-search filtering, 5 live KPI cards, Source Platform distribution, and Data Quality pipeline breakdown.
2. **Buyer Discovery Engine**: Simulated multi-platform discovery (Google Maps, LinkedIn, ImportYeti, Business Directories, Trade Shows, Company Websites) plus manual entry and CSV import/export.
3. **Email Validation**: Strict syntax validation and disposable domain filtering.
4. **AI Buyer Classification**: Separates B2B buyers (importers, wholesalers, showrooms, retailers) from individual consumers.
5. **Duplicate Prevention**: Flags and removes duplicate buyer emails and company records before outreach.
6. **Gmail Outreach & PDF Attachment**: Merge-tag email composer, live preview, local/preset PDF presentation attachment, and a 5-point Anti-Spam Guardrail gate.
7. **History & Cold-Call Tracker**: Persistent `localStorage` sent-email audit trail and a showroom cold-calling tracker to capture missing emails over the phone.
