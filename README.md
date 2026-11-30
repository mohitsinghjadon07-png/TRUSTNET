# TrustNet — Suspicious Login Activity Detector

TrustNet is a browser-based security analytics prototype. It imports login-event CSV files, analyzes the events using **Python executed in the browser via Pyodide**, and presents risk findings in a React dashboard. React 19, Vite, Motion for React, React Three Fiber, Three.js and Node.js power the interface and build pipeline. Node.js is used to install dependencies and build the static site; it is not a hosted backend.

## Features

- CSV import with column validation and a built-in sample dataset.
- Python detection engine for brute-force patterns, unfamiliar IPs/devices/countries, unusual login hours, and shared-source-IP activity.
- Per-event risk scores, severity labels, findings, and summary metrics.
- Interactive 3D activity visualization (React Three Fiber / Three.js).
- Responsive React UI with Motion for React animations.
- GitHub Pages deployment workflow.

## Important security and accuracy boundaries

This is a **log-analysis prototype**, not an endpoint agent or identity-provider integration. It does not monitor accounts by itself, block logins, query threat-intelligence feeds, or verify IP geolocation. It only analyzes events supplied by the operator. "New country" and "new device" findings are based on the history present in the uploaded file, not external identity records. Results are heuristics and require human review.

All analysis runs locally in the visitor's browser. Do not upload real credentials, passwords, session cookies, tokens, or sensitive production logs to a public demo. Use synthetic or sanitized data.

## CSV format

Required columns:

| Column | Meaning | Example |
|---|---|---|
| timestamp | ISO 8601 date/time | `2026-11-30T09:15:00Z` |
| username | Account identifier | `alex` |
| source_ip | Source IP address | `203.0.113.10` |
| success | `true` or `false` | `false` |
| country | Optional country label | `IN` |
| device_id | Optional device identifier | `laptop-01` |
| user_agent | Optional browser/client label | `Chrome / Windows` |

The sample CSV in `public/sample-logins.csv` demonstrates the format. Timestamps should include a timezone (`Z` or an explicit offset) for consistent interpretation.

## Run locally

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Pyodide is loaded from the jsDelivr CDN at runtime; the first analysis may take a few seconds while the Python WebAssembly runtime initializes. An internet connection is required for the first runtime load.

## Deploy to GitHub Pages

1. Create a GitHub repository named **TRUSTNET** (or change `base` in `vite.config.js` and the workflow environment if you choose another repository name).
2. Upload/push the contents of this folder to the repository's `main` branch.
3. In GitHub, open **Settings → Pages** and set the source to **GitHub Actions**.
4. The workflow `.github/workflows/deploy.yml` builds and deploys the site after each push.
5. Your site URL will be `https://YOUR-USERNAME.github.io/TRUSTNET/`.

If your repository name is different, update `base` in `vite.config.js` to `/<REPOSITORY-NAME>/`.

## Detection rules

The Python engine uses explainable heuristics:
- Repeated failed logins from the same username and IP in a 10-minute window.
- Successful login shortly after repeated failures from the same username and IP.
- IPs not previously observed for a username in the supplied history.
- Devices not previously observed for a username in the supplied history.
- Country labels not previously observed for a username in the supplied history (only when a country column is provided).
- Login outside the expected-hour band (default 06:00–22:00 in the timezone encoded by the timestamp).
- One IP attempting multiple distinct usernames.

These rules are deliberately transparent. Country labels are not verified against IP geolocation; they are treated only as input log fields. Login-hour checks use the timezone encoded in each timestamp. The default thresholds can be adjusted in `src/engine/pythonEngine.js` before calling the Python engine. Tune thresholds for your environment before relying on the output.

## Project structure

```text
TRUSTNET/
├── .github/workflows/deploy.yml
├── public/
│   ├── python/detector.py
│   └── sample-logins.csv
├── tests/
│   └── test_detector.py
├── src/
│   ├── components/
│   ├── engine/
│   │   ├── parseCsv.js
│   │   └── pythonEngine.js
│   ├── pages/
│   ├── styles/
│   ├── three/
│   ├── App.jsx
│   └── main.jsx
├── index.html
├── package.json
└── vite.config.js
```

## License

Educational prototype. Add a license before redistributing.
