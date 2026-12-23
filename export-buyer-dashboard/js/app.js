/* ==========================================================================
   Main Application Controller & Event Wiring
   ========================================================================== */
window.ExportDash = window.ExportDash || {};

(function () {
  const { Data, Modules, Charts, Outreach } = window.ExportDash;

  const state = {
    leads: Data.loadLeads(),
    history: Data.loadHistory(),
    activeView: "overview",
    activeSubtab: "email-history",
    selectedIds: new Set(),
    overviewFilters: {
      product: "All",
      state: "All",
      city: "All"
    },
    tableFilter: "all", // all | b2b | invalid | individual | duplicates
    searchQuery: "",
    customPdfName: ""
  };

  // --- Utilities ---
  function showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3400);
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function saveState() {
    Data.saveLeads(state.leads);
    Data.saveHistory(state.history);
  }

  function getFilteredOverviewLeads() {
    return state.leads.filter((l) => {
      if (state.overviewFilters.product !== "All" && l.product !== state.overviewFilters.product) return false;
      if (state.overviewFilters.state !== "All" && l.state !== state.overviewFilters.state) return false;
      if (state.overviewFilters.city !== "All" && l.city !== state.overviewFilters.city) return false;
      return true;
    });
  }

  function getSelectedOutreachRecipients() {
    const mode = document.getElementById("outreach-target-mode").value;
    if (mode === "selected") {
      return state.leads.filter((l) => state.selectedIds.has(l.id));
    }
    return state.leads.filter(
      (l) => l.emailStatus === "Valid" && l.buyerType === "B2B Business" && l.outreachStatus !== "Sent"
    );
  }

  function getActiveAttachmentName() {
    if (state.customPdfName) return state.customPdfName;
    return document.getElementById("preset-pdf-select").value;
  }

  // --- Rendering ---
  function updateSidebarCounts() {
    const dupIds = Modules.findDuplicateIds(state.leads);
    const readyCount = state.leads.filter(
      (l) => !dupIds.has(l.id) && l.emailStatus === "Valid" && l.buyerType === "B2B Business" && l.outreachStatus !== "Sent"
    ).length;

    document.getElementById("nav-count-leads").textContent = state.leads.length;
    document.getElementById("nav-count-outreach").textContent = readyCount;
    document.getElementById("nav-count-history").textContent = state.history.length;
  }

  function renderOverview() {
    const filtered = getFilteredOverviewLeads();
    const dupIds = Modules.findDuplicateIds(filtered);

    const total = filtered.length;
    const validB2B = filtered.filter((l) => !dupIds.has(l.id) && l.emailStatus === "Valid" && l.buyerType === "B2B Business").length;
    const issues = filtered.filter((l) => dupIds.has(l.id) || l.emailStatus === "Invalid" || l.buyerType === "Individual").length;
    const sent = filtered.filter((l) => l.outreachStatus === "Sent").length;
    const callsDone = filtered.filter((l) => l.callStatus && l.callStatus !== "Not Called").length;

    document.getElementById("kpi-total").textContent = total;
    document.getElementById("kpi-b2b").textContent = validB2B;
    document.getElementById("kpi-issues").textContent = issues;
    document.getElementById("kpi-sent").textContent = sent;
    document.getElementById("kpi-calls").textContent = callsDone;

    Charts.renderSourceBarChart(document.getElementById("chart-sources"), filtered);
    Charts.renderPipelineDonutChart(document.getElementById("chart-pipeline"), filtered, dupIds);
  }

  function renderLeadsTable() {
    const tbody = document.getElementById("leads-tbody");
    const dupIds = Modules.findDuplicateIds(state.leads);
    const q = state.searchQuery.trim().toLowerCase();

    const rows = state.leads.filter((l) => {
      if (state.tableFilter === "b2b" && !(l.buyerType === "B2B Business" && l.emailStatus === "Valid")) return false;
      if (state.tableFilter === "invalid" && l.emailStatus !== "Invalid") return false;
      if (state.tableFilter === "individual" && l.buyerType !== "Individual") return false;
      if (state.tableFilter === "duplicates" && !dupIds.has(l.id)) return false;

      if (q) {
        const hay = `${l.buyerName} ${l.company} ${l.email} ${l.city} ${l.state} ${l.product} ${l.source}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" class="empty-state">No buyer leads match this filter.</td></tr>`;
      return;
    }

    tbody.innerHTML = rows
      .map((l) => {
        const isDup = dupIds.has(l.id);
        const checked = state.selectedIds.has(l.id) ? "checked" : "";

        const emailBadge =
          l.emailStatus === "Valid"
            ? `<span class="badge badge-success">Valid</span>`
            : l.emailStatus === "Invalid"
            ? `<span class="badge badge-danger">Invalid</span>`
            : `<span class="badge badge-neutral">Unchecked</span>`;

        const aiBadge =
          l.buyerType === "B2B Business"
            ? `<span class="badge badge-blue">B2B (${l.aiConfidence || 90}%)</span>`
            : l.buyerType === "Individual"
            ? `<span class="badge badge-purple">Individual</span>`
            : `<span class="badge badge-neutral">Pending</span>`;

        const statusBadge = isDup
          ? `<span class="badge badge-warning">Duplicate</span>`
          : l.outreachStatus === "Sent"
          ? `<span class="badge badge-success">Sent</span>`
          : `<span class="badge badge-neutral">Ready / New</span>`;

        return `
          <tr>
            <td><input type="checkbox" class="lead-checkbox" data-id="${escapeHtml(l.id)}" ${checked}></td>
            <td>
              <div class="cell-primary">${escapeHtml(l.company)}</div>
              <div class="cell-sub">${escapeHtml(l.buyerName)} &middot; ${escapeHtml(l.role)}</div>
            </td>
            <td>
              <div class="cell-primary">${escapeHtml(l.product)}</div>
              <div class="cell-sub">${escapeHtml(l.city)}, ${escapeHtml(l.state)}</div>
            </td>
            <td><span class="badge badge-neutral">${escapeHtml(l.source)}</span></td>
            <td>
              <div style="margin-bottom:3px;">${l.email ? escapeHtml(l.email) : "<span class='cell-sub'>No email (Cold Call)</span>"}</div>
              ${emailBadge}
            </td>
            <td>${escapeHtml(l.phone || "—")}</td>
            <td>${aiBadge}</td>
            <td>${statusBadge}</td>
            <td>
              <button class="btn btn-danger-outline btn-sm btn-delete-lead" data-id="${escapeHtml(l.id)}">Remove</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function renderOutreach() {
    const recipients = getSelectedOutreachRecipients();
    const dupIds = Modules.findDuplicateIds(state.leads);
    const attachmentName = getActiveAttachmentName();

    document.getElementById("outreach-recipient-count").textContent = `${recipients.length} recipient(s) queued`;

    const senderName = document.getElementById("sender-name").value;
    const senderCompany = document.getElementById("sender-company").value;
    const subjectTpl = document.getElementById("email-subject").value;
    const bodyTpl = document.getElementById("email-body").value;

    const sampleLead = recipients[0] || state.leads[0];
    document.getElementById("preview-to").textContent = sampleLead
      ? `${sampleLead.buyerName} <${sampleLead.email || "no-email"}>`
      : "No recipient selected";
    document.getElementById("preview-subject").textContent = Outreach.interpolateTemplate(subjectTpl, sampleLead, senderName, senderCompany);
    document.getElementById("preview-body").textContent = Outreach.interpolateTemplate(bodyTpl, sampleLead, senderName, senderCompany);
    document.getElementById("preview-attachment").textContent = attachmentName || "No PDF attached";

    const { checks, canSend } = Outreach.evaluateGuardrails(recipients, attachmentName, dupIds);
    const listEl = document.getElementById("guardrail-list");
    listEl.innerHTML = checks
      .map(
        (c) => `
        <li class="guardrail-item">
          <span>${escapeHtml(c.label)}</span>
          <span class="badge ${c.passed ? "badge-success" : "badge-danger"}">${c.passed ? "PASS" : "CHECK"}</span>
        </li>
      `
      )
      .join("");

    document.getElementById("btn-send-campaign").disabled = !canSend;
  }

  function renderHistoryAndCalls() {
    // Email History Table
    const historyBody = document.getElementById("history-tbody");
    if (state.history.length === 0) {
      historyBody.innerHTML = `<tr><td colspan="6" class="empty-state">No emails sent yet.</td></tr>`;
    } else {
      historyBody.innerHTML = state.history
        .map(
          (h) => `
          <tr>
            <td>${escapeHtml(h.timestamp)}</td>
            <td>
              <div class="cell-primary">${escapeHtml(h.company)}</div>
              <div class="cell-sub">${escapeHtml(h.recipientName)}</div>
            </td>
            <td>${escapeHtml(h.email)}</td>
            <td>${escapeHtml(h.subject)}</td>
            <td><span class="badge badge-blue">${escapeHtml(h.attachment)}</span></td>
            <td><span class="badge badge-success">${escapeHtml(h.status)}</span></td>
          </tr>
        `
        )
        .join("");
    }

    // Cold-Call Log Table
    const callBody = document.getElementById("calls-tbody");
    const callableLeads = state.leads.filter((l) => l.phone && l.phone.trim().length > 0);
    const callOptions = ["Not Called", "Interested - Email Shared", "Follow-up Required", "Voicemail", "Not Interested"];

    if (callableLeads.length === 0) {
      callBody.innerHTML = `<tr><td colspan="6" class="empty-state">No leads with phone numbers found.</td></tr>`;
    } else {
      callBody.innerHTML = callableLeads
        .map((l) => {
          const opts = callOptions
            .map((opt) => `<option value="${opt}" ${l.callStatus === opt ? "selected" : ""}>${opt}</option>`)
            .join("");

          return `
            <tr>
              <td>
                <div class="cell-primary">${escapeHtml(l.company)}</div>
                <div class="cell-sub">${escapeHtml(l.buyerName)} &middot; ${escapeHtml(l.city)}, ${escapeHtml(l.state)}</div>
              </td>
              <td><strong>${escapeHtml(l.phone)}</strong></td>
              <td>
                <input type="email" class="input call-email-input" data-id="${escapeHtml(l.id)}"
                  placeholder="Add email from call..." value="${escapeHtml(l.email || "")}" style="min-width:190px;">
              </td>
              <td>
                <select class="select call-status-select" data-id="${escapeHtml(l.id)}" style="min-width:170px;">
                  ${opts}
                </select>
              </td>
              <td>
                <input type="text" class="input call-notes-input" data-id="${escapeHtml(l.id)}"
                  placeholder="Add call notes..." value="${escapeHtml(l.callNotes || "")}" style="min-width:190px;">
              </td>
              <td>
                <button class="btn btn-secondary btn-sm btn-save-call" data-id="${escapeHtml(l.id)}">Save</button>
              </td>
            </tr>
          `;
        })
        .join("");
    }
  }

  function renderAll() {
    updateSidebarCounts();
    renderOverview();
    renderLeadsTable();
    renderOutreach();
    renderHistoryAndCalls();
  }

  // --- Populate Geo Selects ---
  function populateGeoSelects() {
    const overviewState = document.getElementById("filter-state");
    const discState = document.getElementById("disc-state");
    const states = Object.keys(Data.GEO_MAP);

    states.forEach((st) => {
      overviewState.insertAdjacentHTML("beforeend", `<option value="${st}">${st}</option>`);
      discState.insertAdjacentHTML("beforeend", `<option value="${st}">${st}</option>`);
    });

    updateCityDropdown("filter-state", "filter-city", true);
    updateCityDropdown("disc-state", "disc-city", false);
  }

  function updateCityDropdown(stateSelectId, citySelectId, includeAll) {
    const selectedState = document.getElementById(stateSelectId).value;
    const cityEl = document.getElementById(citySelectId);
    cityEl.innerHTML = includeAll ? `<option value="All">All Cities</option>` : "";

    const cities = selectedState === "All"
      ? Object.values(Data.GEO_MAP).flat()
      : (Data.GEO_MAP[selectedState] || []);

    cities.forEach((c) => {
      cityEl.insertAdjacentHTML("beforeend", `<option value="${c}">${c}</option>`);
    });
  }

  // --- Event Binding ---
  function bindEvents() {
    // Sidebar navigation
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const view = btn.dataset.view;
        state.activeView = view;
        document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");

        document.querySelectorAll(".view-section").forEach((sec) => sec.classList.remove("active"));
        document.getElementById(`view-${view}`).classList.add("active");

        const titles = {
          overview: ["Overview & Analytics", "US Export Buyer Pipeline — Geo & Source Intelligence"],
          discovery: ["Buyer Discovery & Data Quality", "Multi-platform scraping, email validation, AI classification & deduplication"],
          outreach: ["Gmail Outreach & PDF Presentation", "Personalized B2B outreach with PDF catalogs & anti-spam guardrails"],
          history: ["Email History & Cold-Call Log", "Persistent audit trail & showroom phone-outreach CRM"]
        };
        document.getElementById("page-title").textContent = titles[view][0];
        document.getElementById("page-subtitle").textContent = titles[view][1];

        document.getElementById("sidebar").classList.remove("open");
        renderAll();
      });
    });

    // Mobile sidebar toggle
    document.getElementById("mobile-menu-btn").addEventListener("click", () => {
      document.getElementById("sidebar").classList.toggle("open");
    });

    // Overview Geo/Product filters
    document.getElementById("filter-product").addEventListener("change", (e) => {
      state.overviewFilters.product = e.target.value;
      renderOverview();
    });
    document.getElementById("filter-state").addEventListener("change", (e) => {
      state.overviewFilters.state = e.target.value;
      state.overviewFilters.city = "All";
      updateCityDropdown("filter-state", "filter-city", true);
      renderOverview();
    });
    document.getElementById("filter-city").addEventListener("change", (e) => {
      state.overviewFilters.city = e.target.value;
      renderOverview();
    });

    // Discovery Engine state->city cascade & Run Discovery
    document.getElementById("disc-state").addEventListener("change", () => {
      updateCityDropdown("disc-state", "disc-city", false);
    });

    document.getElementById("btn-run-discovery").addEventListener("click", () => {
      const product = document.getElementById("disc-product").value;
      const stateName = document.getElementById("disc-state").value;
      const city = document.getElementById("disc-city").value;
      const source = document.getElementById("disc-source").value;

      const discovered = Modules.discoverNewLeads({
        product,
        state: stateName,
        city,
        source,
        existingLeads: state.leads
      });
      state.leads = [...discovered, ...state.leads];
      saveState();
      renderAll();
      showToast(`Discovered ${discovered.length} new buyer lead(s) in ${city}, ${stateName} via ${source}.`, "success");
    });

    // Data Quality Buttons
    document.getElementById("btn-validate-emails").addEventListener("click", () => {
      const res = Modules.runEmailValidation(state.leads);
      state.leads = res.leads;
      saveState();
      renderAll();
      showToast(`Email Validation complete: ${res.validCount} valid, ${res.invalidCount} invalid/missing.`, "success");
    });

    document.getElementById("btn-classify-ai").addEventListener("click", () => {
      const res = Modules.runAIClassification(state.leads);
      state.leads = res.leads;
      saveState();
      renderAll();
      showToast(`AI Classification complete: ${res.b2bCount} B2B buyers, ${res.individualCount} individuals filtered.`, "success");
    });

    document.getElementById("btn-deduplicate").addEventListener("click", () => {
      const res = Modules.removeDuplicates(state.leads);
      state.leads = res.leads;
      saveState();
      renderAll();
      if (res.removedCount > 0) {
        showToast(`Removed ${res.removedCount} duplicate buyer record(s).`, "warning");
      } else {
        showToast("No duplicate records found.", "info");
      }
    });

    // Quick Pipeline button on Overview
    document.getElementById("btn-quick-clean").addEventListener("click", () => {
      let res1 = Modules.removeDuplicates(state.leads);
      let res2 = Modules.runEmailValidation(res1.leads);
      let res3 = Modules.runAIClassification(res2.leads);
      state.leads = res3.leads;
      saveState();
      renderAll();
      showToast(
        `Full Pipeline Run: ${res1.removedCount} dupes removed, ${res2.validCount} valid emails, ${res3.b2bCount} B2B buyers ready.`,
        "success"
      );
    });

    // CSV Import & Export
    document.getElementById("csv-import-input").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const imported = Modules.parseCSV(ev.target.result, state.leads.length);
        if (imported.length === 0) {
          showToast("No valid rows found in CSV file.", "danger");
          return;
        }
        state.leads = [...imported, ...state.leads];
        saveState();
        renderAll();
        showToast(`Imported ${imported.length} buyer lead(s) from ${file.name}.`, "success");
        e.target.value = "";
      };
      reader.readAsText(file);
    });

    document.getElementById("btn-export-csv").addEventListener("click", () => {
      const csv = Modules.exportLeadsToCSV(state.leads);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "us-export-buyers-database.csv";
      link.click();
      URL.revokeObjectURL(url);
      showToast("Exported buyer database to CSV.", "success");
    });

    // Table Search & Filter Pills
    document.getElementById("lead-search").addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderLeadsTable();
    });

    document.querySelectorAll(".pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        document.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        state.tableFilter = pill.dataset.filter;
        renderLeadsTable();
      });
    });

    // Select All & Individual Checkboxes + Row Delete
    document.getElementById("select-all-leads").addEventListener("change", (e) => {
      const checked = e.target.checked;
      document.querySelectorAll(".lead-checkbox").forEach((cb) => {
        cb.checked = checked;
        if (checked) state.selectedIds.add(cb.dataset.id);
        else state.selectedIds.delete(cb.dataset.id);
      });
      renderOutreach();
    });

    document.getElementById("leads-tbody").addEventListener("change", (e) => {
      if (e.target.classList.contains("lead-checkbox")) {
        const id = e.target.dataset.id;
        if (e.target.checked) state.selectedIds.add(id);
        else state.selectedIds.delete(id);
        renderOutreach();
      }
    });

    document.getElementById("leads-tbody").addEventListener("click", (e) => {
      if (e.target.classList.contains("btn-delete-lead")) {
        const id = e.target.dataset.id;
        state.leads = state.leads.filter((l) => l.id !== id);
        state.selectedIds.delete(id);
        saveState();
        renderAll();
        showToast("Buyer record removed.", "info");
      }
    });

    // Manual Buyer Modal
    const modal = document.getElementById("manual-modal");
    document.getElementById("btn-open-manual").addEventListener("click", () => modal.classList.add("open"));
    document.getElementById("btn-close-manual").addEventListener("click", () => modal.classList.remove("open"));
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.remove("open");
    });

    document.getElementById("manual-buyer-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const newLead = {
        id: `LD-MAN-${Date.now().toString().slice(-4)}`,
        buyerName: document.getElementById("man-name").value.trim(),
        role: document.getElementById("man-role").value.trim() || "Buyer",
        company: document.getElementById("man-company").value.trim(),
        product: document.getElementById("man-product").value,
        country: "United States",
        state: document.getElementById("man-state").value,
        city: document.getElementById("man-city").value.trim() || "Houston",
        source: document.getElementById("man-source").value,
        email: document.getElementById("man-email").value.trim(),
        phone: document.getElementById("man-phone").value.trim(),
        website: document.getElementById("man-website").value.trim(),
        emailStatus: "Unchecked",
        buyerType: "Pending",
        aiConfidence: null,
        outreachStatus: "Not Contacted",
        callStatus: "Not Called",
        callNotes: "Added via Manual Export entry"
      };
      state.leads.unshift(newLead);
      saveState();
      e.target.reset();
      modal.classList.remove("open");
      renderAll();
      showToast(`Added ${newLead.company} to buyer database.`, "success");
    });

    // Outreach Composer live updates
    ["outreach-target-mode", "sender-name", "sender-company", "email-subject", "email-body", "preset-pdf-select"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderOutreach);
      document.getElementById(id).addEventListener("change", renderOutreach);
    });

    document.getElementById("custom-pdf-input").addEventListener("change", (e) => {
      const file = e.target.files[0];
      state.customPdfName = file ? file.name : "";
      renderOutreach();
    });

    document.getElementById("btn-send-campaign").addEventListener("click", () => {
      const recipients = getSelectedOutreachRecipients();
      const dupIds = Modules.findDuplicateIds(state.leads);
      const attachmentName = getActiveAttachmentName();
      const { canSend } = Outreach.evaluateGuardrails(recipients, attachmentName, dupIds);

      if (!canSend) {
        showToast("Resolve all Anti-Spam Guardrails before sending.", "danger");
        return;
      }

      const senderName = document.getElementById("sender-name").value;
      const senderCompany = document.getElementById("sender-company").value;
      const subjectTpl = document.getElementById("email-subject").value;
      const now = new Date().toLocaleString();

      recipients.forEach((r) => {
        r.outreachStatus = "Sent";
        state.history.unshift({
          id: `EM-${Date.now().toString().slice(-5)}`,
          timestamp: now,
          recipientName: r.buyerName,
          company: r.company,
          email: r.email,
          subject: Outreach.interpolateTemplate(subjectTpl, r, senderName, senderCompany),
          attachment: attachmentName,
          status: "Delivered"
        });
      });

      state.selectedIds.clear();
      saveState();
      renderAll();
      showToast(`Sent ${recipients.length} personalized B2B outreach email(s) with ${attachmentName}.`, "success");
    });

    // History / Cold-Call Subtabs
    document.querySelectorAll(".subtab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".subtab-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const target = btn.dataset.subtab;
        document.getElementById("subtab-email-history").style.display = target === "email-history" ? "block" : "none";
        document.getElementById("subtab-cold-calls").style.display = target === "cold-calls" ? "block" : "none";
      });
    });

    // Save inline cold-call row updates
    document.getElementById("calls-tbody").addEventListener("click", (e) => {
      if (!e.target.classList.contains("btn-save-call")) return;
      const id = e.target.dataset.id;
      const lead = state.leads.find((l) => l.id === id);
      if (!lead) return;

      const emailVal = document.querySelector(`.call-email-input[data-id="${id}"]`).value.trim();
      const statusVal = document.querySelector(`.call-status-select[data-id="${id}"]`).value;
      const notesVal = document.querySelector(`.call-notes-input[data-id="${id}"]`).value.trim();

      lead.email = emailVal;
      lead.emailStatus = emailVal ? Modules.validateSingleEmail(emailVal) : "Invalid";
      lead.callStatus = statusVal;
      lead.callNotes = notesVal;

      saveState();
      renderAll();
      showToast(`Saved cold-call update for ${lead.company}.`, "success");
    });

    // Reset Demo Data
    document.getElementById("btn-reset-demo").addEventListener("click", () => {
      const fresh = Data.resetAll();
      state.leads = fresh.leads;
      state.history = fresh.history;
      state.selectedIds.clear();
      renderAll();
      showToast("Reset dashboard to default sample dataset.", "info");
    });
  }

  // --- Init ---
  document.addEventListener("DOMContentLoaded", () => {
    populateGeoSelects();
    bindEvents();
    renderAll();
  });
})();
