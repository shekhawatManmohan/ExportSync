/* ==========================================================================
   Zero-Dependency Interactive Visualizations (Horizontal Bar & SVG Donut)
   ========================================================================== */
window.ExportDash = window.ExportDash || {};

window.ExportDash.Charts = (function () {
  const BAR_COLORS = [
    "#2563eb", "#0ea5e9", "#7c3aed", "#10b981", "#f59e0b", "#ec4899", "#64748b"
  ];

  function renderSourceBarChart(containerEl, leads) {
    if (!containerEl) return;
    const counts = {};
    leads.forEach((l) => {
      counts[l.source] = (counts[l.source] || 0) + 1;
    });

    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    if (entries.length === 0) {
      containerEl.innerHTML = `<div class="empty-state">No leads match the current filters.</div>`;
      return;
    }

    const maxVal = Math.max(...entries.map((e) => e[1]), 1);

    containerEl.innerHTML = entries
      .map(([source, count], idx) => {
        const pct = Math.round((count / maxVal) * 100);
        const color = BAR_COLORS[idx % BAR_COLORS.length];
        return `
          <div class="bar-chart-row" title="${source}: ${count} leads">
            <div class="bar-label">${source}</div>
            <div class="bar-track">
              <div class="bar-fill" style="width:${pct}%; background:${color};"></div>
            </div>
            <div class="bar-count">${count}</div>
          </div>
        `;
      })
      .join("");
  }

  function renderPipelineDonutChart(containerEl, leads, dupIds) {
    if (!containerEl) return;

    let readyB2B = 0;
    let contacted = 0;
    let individual = 0;
    let invalid = 0;
    let duplicates = 0;
    let unchecked = 0;

    leads.forEach((l) => {
      if (dupIds.has(l.id)) {
        duplicates++;
      } else if (l.outreachStatus === "Sent") {
        contacted++;
      } else if (l.emailStatus === "Invalid") {
        invalid++;
      } else if (l.buyerType === "Individual") {
        individual++;
      } else if (l.emailStatus === "Valid" && l.buyerType === "B2B Business") {
        readyB2B++;
      } else {
        unchecked++;
      }
    });

    const segments = [
      { label: "Verified B2B Ready", value: readyB2B, color: "#10b981" },
      { label: "Outreach Sent", value: contacted, color: "#2563eb" },
      { label: "Pending Validation/AI", value: unchecked, color: "#94a3b8" },
      { label: "Individual Filtered", value: individual, color: "#7c3aed" },
      { label: "Invalid / Missing Email", value: invalid, color: "#ef4444" },
      { label: "Duplicate Flagged", value: duplicates, color: "#f59e0b" }
    ];

    const total = leads.length;
    if (total === 0) {
      containerEl.innerHTML = `<div class="empty-state">No leads available to visualize.</div>`;
      return;
    }

    const radius = 64;
    const circumference = 2 * Math.PI * radius;
    let cumulativeOffset = 0;

    const circles = segments
      .filter((s) => s.value > 0)
      .map((s) => {
        const dashLength = (s.value / total) * circumference;
        const dashArray = `${dashLength} ${circumference - dashLength}`;
        const offset = -cumulativeOffset;
        cumulativeOffset += dashLength;
        return `
          <circle
            cx="85" cy="85" r="${radius}"
            fill="transparent"
            stroke="${s.color}"
            stroke-width="24"
            stroke-dasharray="${dashArray}"
            stroke-dashoffset="${offset}"
            transform="rotate(-90 85 85)">
            <title>${s.label}: ${s.value}</title>
          </circle>
        `;
      })
      .join("");

    const legendHtml = segments
      .map((s) => `
        <div class="legend-item">
          <div class="legend-left">
            <span class="legend-dot" style="background:${s.color}"></span>
            <span>${s.label}</span>
          </div>
          <strong>${s.value}</strong>
        </div>
      `)
      .join("");

    containerEl.innerHTML = `
      <div class="donut-wrap">
        <svg width="170" height="170" viewBox="0 0 170 170" aria-label="Pipeline Status Chart">
          <circle cx="85" cy="85" r="${radius}" fill="transparent" stroke="#f1f5f9" stroke-width="24"></circle>
          ${circles}
          <text x="85" y="81" text-anchor="middle" font-size="22" font-weight="700" fill="#0f172a">${total}</text>
          <text x="85" y="100" text-anchor="middle" font-size="11" font-weight="600" fill="#64748b">TOTAL LEADS</text>
        </svg>
        <div class="donut-legend">${legendHtml}</div>
      </div>
    `;
  }

  return {
    renderSourceBarChart,
    renderPipelineDonutChart
  };
})();
