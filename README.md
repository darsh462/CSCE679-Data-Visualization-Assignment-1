# CSCE 679 – Data Visualization – Assignment 1

This repository implements the **Matrix View** for **Hong Kong Monthly Temperature** using **D3.js**.

## What’s implemented (matches the assignment requirements)

- **Matrix layout:** x-axis = year, y-axis = month (each cell = one month in one year)
- **Background encoding (click to toggle):** monthly temperature encoded by color
  - Click anywhere on the matrix to switch between **MAX** and **MIN** encoding
- **Tooltip (hover):** shows **date**, **daily max**, and **daily min**
- **Mini line chart (per cell):** daily temperature trends (max + min) within each month
- **Legend:** shows mapping between temperature values (0–40 °C) and colors

## Run locally

Because the page loads `temperature_daily.csv`, you should run a local web server.

### Option A: VS Code Live Server
1. Install the **Live Server** extension
2. Right-click `index.html` → **Open with Live Server**

### Option B: Python
From the repo root:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Files

- `index.html` – page skeleton
- `src/main.js` – all visualization logic (modular, well-commented)
- `src/styles.css` – styling
- `temperature_daily.csv` – dataset (copied here for convenience)
- `img.png` – reference screenshot (for visual comparison)

## AI usage log & reflection

Per assignment instructions, add:
- `Interaction-Log.md` – copy/paste the interaction log with AI
- `AI-Reflection.md` – short reflection on how AI helped
