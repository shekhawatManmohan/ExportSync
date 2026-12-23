/* ==========================================================================
   Core Pipeline Modules:
   1. Buyer Discovery Simulator (API / Geo Narrow Search)
   2. Email Validation Module
   3. Gemini-Style AI B2B Classification Module
   4. Duplicate Prevention & Deduplication Module
   5. CSV Parser & Exporter
   ========================================================================== */
window.ExportDash = window.ExportDash || {};

window.ExportDash.Modules = (function () {
  const DISPOSABLE_DOMAINS = ["mailinator.com", "tempmail.com", "10minutemail.com", "guerrillamail.com"];
  const FREE_DOMAINS = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com"];
  const B2B_KEYWORDS = [
    "wholesale", "importer", "imports", "distributor", "showroom", "retail",
    "supply", "gallery", "wellness", "decor", "lighting", "lamps", "furnishings",
    "llc", "inc", "corp", "living", "studio", "store", "trading"
  ];
  const B2B_ROLES = ["buyer", "purchas", "import", "sourcing", "procurement", "merchandising", "owner", "manager", "director", "ceo", "vendor"];

  // 1. Email Validation Module
  function validateSingleEmail(email) {
    if (!email || !email.trim()) return "Invalid";
    const cleaned = email.trim().toLowerCase();
    // Strict RFC-like check, disallowing consecutive dots
    const emailRegex = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;
    if (!emailRegex.test(cleaned) || cleaned.includes("..")) {
      return "Invalid";
    }
    const domain = cleaned.split("@")[1];
    if (DISPOSABLE_DOMAINS.includes(domain)) {
      return "Invalid";
    }
    return "Valid";
  }

  function runEmailValidation(leads) {
    let validCount = 0;
    let invalidCount = 0;
    const updated = leads.map((lead) => {
      const status = validateSingleEmail(lead.email);
      if (status === "Valid") validCount++;
      else invalidCount++;
      return Object.assign({}, lead, { emailStatus: status });
    });
    return { leads: updated, validCount, invalidCount };
  }

  // 2. AI Buyer Classification Module (B2B vs Individual)
  function classifySingleLead(lead) {
    let score = 0;
    const companyLower = (lead.company || "").toLowerCase();
    const roleLower = (lead.role || "").toLowerCase();
    const emailLower = (lead.email || "").toLowerCase();
    const domain = emailLower.includes("@") ? emailLower.split("@")[1] : "";

    if (B2B_KEYWORDS.some((kw) => companyLower.includes(kw))) score += 45;
    if (B2B_ROLES.some((kw) => roleLower.includes(kw))) score += 35;
    if (lead.website && lead.website.trim().length > 3) score += 15;
    if (domain && !FREE_DOMAINS.includes(domain)) score += 20;

    if (companyLower === "self" || companyLower.includes("personal") || roleLower.includes("hobbyist") || roleLower.includes("individual")) {
      score -= 60;
    }

    if (score >= 45) {
      return { buyerType: "B2B Business", aiConfidence: Math.min(99, Math.max(78, score)) };
    }
    return { buyerType: "Individual", aiConfidence: Math.min(96, Math.max(72, 100 - Math.max(0, score))) };
  }

  function runAIClassification(leads) {
    let b2bCount = 0;
    let individualCount = 0;
    const updated = leads.map((lead) => {
      const result = classifySingleLead(lead);
      if (result.buyerType === "B2B Business") b2bCount++;
      else individualCount++;
      return Object.assign({}, lead, result);
    });
    return { leads: updated, b2bCount, individualCount };
  }

  // 3. Duplicate Detection & Removal Module
  function findDuplicateIds(leads) {
    const seenEmails = new Set();
    const seenCompanyPhone = new Set();
    const dupIds = new Set();

    leads.forEach((lead) => {
      const normEmail = (lead.email || "").trim().toLowerCase();
      const normKey = `${(lead.company || "").trim().toLowerCase()}|${(lead.phone || "").replace(/\D/g, "")}`;

      if (normEmail && seenEmails.has(normEmail)) {
        dupIds.add(lead.id);
      } else if (!normEmail && normKey.length > 5 && seenCompanyPhone.has(normKey)) {
        dupIds.add(lead.id);
      } else {
        if (normEmail) seenEmails.add(normEmail);
        if (normKey.length > 5) seenCompanyPhone.add(normKey);
      }
    });
    return dupIds;
  }

  function removeDuplicates(leads) {
    const dupIds = findDuplicateIds(leads);
    const cleaned = leads.filter((lead) => !dupIds.has(lead.id));
    return { leads: cleaned, removedCount: dupIds.size };
  }

  // 4. Discovery Simulator (Mimics API Export & Geo Narrow Search: Country -> State -> City)
  function discoverNewLeads({ product, state, city, source, existingLeads }) {
    const samplePrefixes = ["Apex", "Lotus", "Heritage", "Zenith", "Artisan", "Radiant", "Serene", "Solstice"];
    const sampleSuffixes = {
      "Singing Bowls": ["Sound Healing Showroom", "Holistic Supply Co.", "Wellness Importers"],
      "Home Decor": ["Home Decor Gallery", "Interior Furnishings LLC", "Decor Wholesale"],
      "Lamps & Lighting": ["Lighting Showroom", "Lamps & Fixtures Corp.", "Design Lighting Studio"]
    };
    const buyerNames = ["Olivia Grant", "Liam Foster", "Sophia Reed", "Noah Bennett", "Ava Morales", "Ethan Clark"];
    const roles = ["Senior Buyer", "Purchasing Manager", "Import Director", "Showroom Owner", "Category Buyer"];

    const count = 2;
    const newLeads = [];
    const baseNum = existingLeads.length + 1015 + Math.floor(Math.random() * 500);

    for (let i = 0; i < count; i++) {
      const prefix = samplePrefixes[Math.floor(Math.random() * samplePrefixes.length)];
      const suffixes = sampleSuffixes[product] || sampleSuffixes["Home Decor"];
      const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
      const company = `${city} ${prefix} ${suffix}`;
      const buyerName = buyerNames[Math.floor(Math.random() * buyerNames.length)];
      const role = roles[Math.floor(Math.random() * roles.length)];
      const slug = `${prefix}${city}`.toLowerCase().replace(/[^a-z0-9]/g, "");
      const hasEmail = !(source === "Google Maps" && i === 1); // Reflects video note: some showrooms only list phone
      const email = hasEmail ? `buying@${slug}decor.com` : "";
      const areaCode = state === "Texas" ? "713" : state === "California" ? "310" : state === "New York" ? "212" : state === "Florida" ? "305" : "312";
      const rand4 = String(1000 + Math.floor(Math.random() * 8999));

      newLeads.push({
        id: `LD-${baseNum + i}`,
        buyerName,
        role,
        company,
        product,
        country: "United States",
        state,
        city,
        source,
        email,
        phone: `+1 (${areaCode}) 555-${rand4}`,
        website: `${slug}decor.com`,
        emailStatus: "Unchecked",
        buyerType: "Pending",
        aiConfidence: null,
        outreachStatus: "Not Contacted",
        callStatus: "Not Called",
        callNotes: hasEmail ? "" : "Discovered via Google Maps — cold call for buyer email."
      });
    }
    return newLeads;
  }

  // 5. CSV Import & Export
  function splitCSVLine(line) {
    const result = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  }

  function parseCSV(text, existingCount) {
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) return [];

    const headers = splitCSVLine(lines[0]).map((h) => h.toLowerCase());
    const parsed = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = splitCSVLine(lines[i]);
      const row = {};
      headers.forEach((h, idx) => {
        row[h] = cols[idx] || "";
      });

      parsed.push({
        id: `LD-CSV-${existingCount + i}`,
        buyerName: row.buyername || row.buyer_name || row.name || "Unknown Contact",
        role: row.role || row.title || "Buyer",
        company: row.company || row.showroom || "Imported Company",
        product: row.product || "Singing Bowls",
        country: row.country || "United States",
        state: row.state || "Texas",
        city: row.city || "Houston",
        source: row.source || "Business Directories",
        email: row.email || "",
        phone: row.phone || "",
        website: row.website || "",
        emailStatus: "Unchecked",
        buyerType: "Pending",
        aiConfidence: null,
        outreachStatus: "Not Contacted",
        callStatus: "Not Called",
        callNotes: row.notes || "Imported via CSV"
      });
    }
    return parsed;
  }

  function exportLeadsToCSV(leads) {
    const headers = [
      "ID", "Buyer Name", "Role", "Company", "Product", "Country", "State", "City",
      "Source", "Email", "Email Status", "Buyer Type", "Phone", "Website", "Outreach Status", "Call Status", "Call Notes"
    ];
    const escape = (val) => `"${String(val == null ? "" : val).replace(/"/g, '""')}"`;
    const rows = leads.map((l) => [
      l.id, l.buyerName, l.role, l.company, l.product, l.country, l.state, l.city,
      l.source, l.email, l.emailStatus, l.buyerType, l.phone, l.website, l.outreachStatus, l.callStatus, l.callNotes
    ].map(escape).join(","));

    return [headers.join(","), ...rows].join("\n");
  }

  return {
    validateSingleEmail,
    runEmailValidation,
    classifySingleLead,
    runAIClassification,
    findDuplicateIds,
    removeDuplicates,
    discoverNewLeads,
    parseCSV,
    exportLeadsToCSV
  };
})();
