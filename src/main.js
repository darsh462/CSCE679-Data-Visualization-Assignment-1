/* CSCE 679 - Assignment 1
 * Matrix View: Monthly Temperature of Hong Kong (last 10 years)
 * Requirements implemented:
 *  - X axis: year, Y axis: month (matrix cells: month-year)
 *  - Background color encodes monthly max/min temperature (click toggles)
 *  - Tooltip on hover shows date + temperature value(s)
 *  - Mini line chart per cell shows daily temperature changes (max & min)
 *  - Legend maps colors to values
 */

const CONFIG = {
  dataPath: "temperature_daily.csv",

  // Visual layout
  cellWidth: 78,
  cellHeight: 48,
  cellPad: 6,             // inner padding for mini chart
  cellGap: 8,             // gap between cells
  margin: { top: 34, right: 110, bottom: 24, left: 95 },

  // Temperature domain (matches the reference legend)
  tempDomain: [0, 40],

  // Background encoding mode: 'max' or 'min'
  initialMode: "max",
};

const MONTH_NAMES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December"
];

const parseDate = d3.utcParse("%Y-%m-%d");
const formatDate = d3.utcFormat("%Y-%m-%d");

function monthKey(d) {
  // d is a Date
  return d.getUTCMonth(); // 0..11
}

function yearKey(d) {
  return d.getUTCFullYear();
}

/** Load CSV and return filtered last 10 years (by max year in data). */
async function loadTemperatureData() {
  const raw = await d3.csv(CONFIG.dataPath, (row) => {
    const date = parseDate(row.date);
    return {
      date,
      year: yearKey(date),
      month: monthKey(date),
      day: date.getUTCDate(),
      max: +row.max_temperature,
      min: +row.min_temperature,
    };
  });

  // Determine last 10 years using the maximum year present in the dataset
  const maxYear = d3.max(raw, d => d.year);
  const minYear = maxYear - 9;

  const filtered = raw.filter(d => d.year >= minYear && d.year <= maxYear);

  return { filtered, minYear, maxYear };
}

/** Group into cells keyed by year and month; compute monthly summaries. */
function buildMatrixCells(data, years, months) {
  // Map: year -> month -> array of daily records
  const byYearMonth = d3.group(data, d => d.year, d => d.month);

  const cells = [];
  for (const y of years) {
    for (const m of months) {
      const series = byYearMonth.get(y)?.get(m) ?? null;

      // Sort by day for stable line charts
      const sortedSeries = series ? series.slice().sort((a,b) => a.day - b.day) : null;

      // Monthly statistics for background encoding.
      // We use the monthly mean of daily max/min values (robust & matches the visual intent).
      const meanMax = sortedSeries ? d3.mean(sortedSeries, d => d.max) : null;
      const meanMin = sortedSeries ? d3.mean(sortedSeries, d => d.min) : null;

      cells.push({
        year: y,
        month: m,
        series: sortedSeries,
        meanMax,
        meanMin,
      });
    }
  }
  return cells;
}

function createColorScale() {
  // 0°C -> blue, 40°C -> red (matches reference legend direction)
  return d3.scaleSequential(d3.interpolateRdYlBu)
    .domain([CONFIG.tempDomain[1], CONFIG.tempDomain[0]]);
}

function createSvg(container, width, height) {
  return d3.select(container)
    .append("svg")
    .attr("width", width)
    .attr("height", height);
}

function createLegend(svg, colorScale, x, y) {
  const legendHeight = 240;
  const legendWidth = 16;

  // Gradient definition
  const defs = svg.append("defs");
  const gradId = "tempGradient";
  const gradient = defs.append("linearGradient")
    .attr("id", gradId)
    .attr("x1", "0%").attr("x2", "0%")
    .attr("y1", "0%").attr("y2", "100%");

  // Add gradient stops (top = 0°C blue, bottom = 40°C red)
  const stops = d3.range(0, 1.00001, 0.05);
  gradient.selectAll("stop")
    .data(stops)
    .join("stop")
      .attr("offset", d => `${d * 100}%`)
      .attr("stop-color", d => colorScale(CONFIG.tempDomain[0] + d * (CONFIG.tempDomain[1]-CONFIG.tempDomain[0])));

  const legend = svg.append("g")
    .attr("class", "legend")
    .attr("transform", `translate(${x},${y})`);

  legend.append("rect")
    .attr("width", legendWidth)
    .attr("height", legendHeight)
    .attr("fill", `url(#${gradId})`)
    .attr("stroke", "#e5e7eb");

  const legendScale = d3.scaleLinear()
    .domain(CONFIG.tempDomain)
    .range([0, legendHeight]);

  // Tick labels at 0 and 40 to match reference
  const legendAxis = d3.axisRight(legendScale)
    .tickValues([0, 40])
    .tickFormat(d => `${d} Celsius`);

  legend.append("g")
    .attr("transform", `translate(${legendWidth},0)`)
    .call(legendAxis)
    .call(g => g.select(".domain").remove());

  legend.append("text")
    .attr("class", "label")
    .attr("x", 0)
    .attr("y", -10)
    .text("Temperature");
}

/** Draw axes: years across top, months down left. */
function drawAxes(svg, years, months, matrixWidth, matrixHeight) {
  const { margin, cellWidth, cellGap } = CONFIG;

  // X: year labels (top)
  const xScale = d3.scaleBand()
    .domain(years)
    .range([0, matrixWidth])
    .paddingInner(cellGap / (cellWidth + cellGap));

  const xAxis = d3.axisTop(xScale)
    .tickSizeOuter(0);

  svg.append("g")
    .attr("class", "axis")
    .attr("transform", `translate(${margin.left},${margin.top})`)
    .call(xAxis);

  // Y: month labels (left)
  const yScale = d3.scaleBand()
    .domain(months)
    .range([0, matrixHeight])
    .paddingInner(0);

  const yAxis = d3.axisLeft(yScale)
    .tickFormat(m => MONTH_NAMES[m])
    .tickSizeOuter(0);

  svg.append("g")
    .attr("class", "axis")
    .attr("transform", `translate(${margin.left},${margin.top})`)
    .call(yAxis);

  return { xScale, yScale };
}

function cellBackgroundValue(cell, mode) {
  if (!cell.series) return null;
  return mode === "max" ? cell.meanMax : cell.meanMin;
}

/** Render the entire matrix with updateable background mode. */
function renderMatrix(svg, cells, years, months, colorScale, modeState) {
  const { cellWidth, cellHeight, cellGap, cellPad, margin } = CONFIG;

  const matrixWidth  = years.length  * (cellWidth + cellGap) - cellGap;
  const matrixHeight = months.length * (cellHeight + cellGap) - cellGap;

  const { xScale, yScale, xStep, yStep } = drawAxes(svg, years, months, matrixWidth, matrixHeight);

  // Legend on the right
  createLegend(svg, colorScale, margin.left + matrixWidth + 28, margin.top + 18);

  // Global scales for mini charts (consistent across all cells)
  const xMini = d3.scaleLinear().domain([1, 31]).range([cellPad, cellWidth - cellPad]);
  const yMini = d3.scaleLinear().domain(CONFIG.tempDomain).range([cellHeight - cellPad, cellPad]);

  const lineMax = d3.line()
    .x(d => xMini(d.day))
    .y(d => yMini(d.max));

  const lineMin = d3.line()
    .x(d => xMini(d.day))
    .y(d => yMini(d.min));

  // Tooltip
  const tooltip = d3.select("#tooltip");

  function showTooltip(evt, html) {
    tooltip
      .style("opacity", 1)
      .html(html);

    moveTooltip(evt);
  }

  function moveTooltip(evt) {
    tooltip
      .style("left", `${evt.pageX}px`)
      .style("top", `${evt.pageY}px`);
  }

  function hideTooltip() {
    tooltip.style("opacity", 0);
  }

  // Main group for matrix
  const matrixG = svg.append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  const cellG = matrixG.selectAll("g.cell")
    .data(cells, d => `${d.year}-${d.month}`)
    .join("g")
      .attr("class", "cell")
      .attr("transform", d => {
        const x = (years.indexOf(d.year)) * (cellWidth + cellGap);
        const y = (months.indexOf(d.month)) * (cellHeight + cellGap);
        return `translate(${x},${y})`;
      });

  // Background rect
  cellG.append("rect")
    .attr("class", d => d.series ? "bg" : "bg missing")
    .attr("width", cellWidth)
    .attr("height", cellHeight)
    .attr("rx", 0)
    .attr("ry", 0);

  // Mini chart lines (if series exists)
  cellG.filter(d => d.series)
    .append("path")
      .attr("class", "lineMax")
      .attr("d", d => lineMax(d.series));

  cellG.filter(d => d.series)
    .append("path")
      .attr("class", "lineMin")
      .attr("d", d => lineMin(d.series));

  // Cursor line for hover feedback
  cellG.append("line")
    .attr("class", "cursor")
    .attr("x1", cellPad)
    .attr("x2", cellPad)
    .attr("y1", cellPad)
    .attr("y2", cellHeight - cellPad);

  // Hitbox to capture hover interactions
  cellG.append("rect")
    .attr("class", "hitbox")
    .attr("width", cellWidth)
    .attr("height", cellHeight);

  function updateBackgrounds() {
    // Update label
    d3.select("#encodingLabel").text(modeState.mode.toUpperCase());

    cellG.select("rect.bg")
      .attr("fill", d => {
        const v = cellBackgroundValue(d, modeState.mode);
        return v == null ? "#ffffff" : colorScale(v);
      });
  }

  updateBackgrounds();

  // Interaction: click anywhere on matrix group toggles max/min
  matrixG.on("click", () => {
    modeState.mode = (modeState.mode === "max") ? "min" : "max";
    updateBackgrounds();
  });

  // Hover: show daily tooltip value nearest to mouse x position
  cellG.on("mousemove", function(evt, d) {
    if (!d.series) return;

    const [mx] = d3.pointer(evt, this);

    // Map mouse x to day (1..31), clamp, then choose nearest datum
    const dayFloat = xMini.invert(mx);
    const day = Math.max(1, Math.min(31, Math.round(dayFloat)));

    // Find datum for that day if present; otherwise nearest by day
    let datum = d.series.find(s => s.day === day);
    if (!datum) {
      // nearest by absolute distance
      datum = d.series.reduce((best, cur) =>
        Math.abs(cur.day - day) < Math.abs(best.day - day) ? cur : best, d.series[0]);
    }

    // Update cursor position (in cell coordinates)
    const cx = xMini(datum.day);
    d3.select(this).select("line.cursor")
      .attr("x1", cx).attr("x2", cx)
      .style("opacity", 1);

    const html = `
      <div><strong class="mono">Date:</strong> <span class="mono">${formatDate(datum.date)}</span></div>
      <div><strong>Max:</strong> ${datum.max} °C</div>
      <div><strong>Min:</strong> ${datum.min} °C</div>
      <div style="margin-top:6px;color:#d1d5db">
        Background encodes <strong>${modeState.mode.toUpperCase()}</strong> monthly mean.
      </div>
    `;
    showTooltip(evt, html);
  });

  cellG.on("mouseleave", function() {
    d3.select(this).select("line.cursor").style("opacity", 0);
    hideTooltip();
  });

  svg.on("mousemove", (evt) => {
    // Keep tooltip following cursor smoothly
    if (+tooltip.style("opacity") > 0) moveTooltip(evt);
  });
}

/** Main entry point */
async function main() {
  const { filtered, minYear, maxYear } = await loadTemperatureData();

  const years = d3.range(minYear, maxYear + 1);
  const months = d3.range(0, 12);

  const cells = buildMatrixCells(filtered, years, months);

  const colorScale = createColorScale();

  const { cellWidth, cellHeight, cellGap, margin } = CONFIG;
  const matrixWidth  = years.length  * (cellWidth + cellGap) - cellGap;
  const matrixHeight = months.length * (cellHeight + cellGap) - cellGap;

  const svgWidth  = margin.left + matrixWidth + margin.right;
  const svgHeight = margin.top + matrixHeight + margin.bottom;

  const svg = createSvg("#viz", svgWidth, svgHeight);

  const modeState = { mode: CONFIG.initialMode };

  renderMatrix(svg, cells, years, months, colorScale, modeState);
}

main().catch(err => {
  console.error(err);
  d3.select("#viz").append("p")
    .style("color", "crimson")
    .text("Failed to load or render the visualization. See console for details.");
});
