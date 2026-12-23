/* ==========================================================================
   Data Store, Geographic Hierarchy & LocalStorage Persistence
   ========================================================================== */
window.ExportDash = window.ExportDash || {};

window.ExportDash.Data = (function () {
  const STORAGE_KEY_LEADS = "export_dash_leads_v2";
  const STORAGE_KEY_HISTORY = "export_dash_history_v2";

  const GEO_MAP = {
    "Texas": ["Houston", "Austin", "Dallas"],
    "California": ["Los Angeles", "San Francisco", "San Diego"],
    "New York": ["New York City", "Brooklyn", "Buffalo"],
    "Florida": ["Miami", "Orlando", "Tampa"],
    "Illinois": ["Chicago", "Naperville"]
  };

  const PRODUCTS = ["Singing Bowls", "Home Decor", "Lamps & Lighting"];
  const SOURCES = [
    "Google Maps",
    "LinkedIn",
    "ImportYeti",
    "Business Directories",
    "Trade Shows",
    "Company Websites",
    "Facebook"
  ];

  // Realistic initial dataset mirroring the video workflow (includes valid, invalid, individual & duplicate records)
  const INITIAL_LEADS = [
    {
      id: "LD-1001",
      buyerName: "Rachel Alvarez",
      role: "Senior Buyer",
      company: "Harmony Sound & Wellness Showroom",
      product: "Singing Bowls",
      country: "United States",
      state: "Texas",
      city: "Houston",
      source: "Google Maps",
      email: "purchasing@harmonysoundhouston.com",
      phone: "+1 (713) 555-0148",
      website: "harmonysoundhouston.com",
      emailStatus: "Unchecked", // Unchecked | Valid | Invalid
      buyerType: "Pending",     // Pending | B2B Business | Individual
      aiConfidence: null,
      outreachStatus: "Not Contacted", // Not Contacted | Sent
      callStatus: "Not Called",
      callNotes: ""
    },
    {
      id: "LD-1002",
      buyerName: "David Chen",
      role: "Import Manager",
      company: "Lone Star Home Decor Wholesale",
      product: "Home Decor",
      country: "United States",
      state: "Texas",
      city: "Houston",
      source: "ImportYeti",
      email: "d.chen@lonestarhomedecor.com",
      phone: "+1 (713) 555-0192",
      website: "lonestarhomedecor.com",
      emailStatus: "Unchecked",
      buyerType: "Pending",
      aiConfidence: null,
      outreachStatus: "Not Contacted",
      callStatus: "Interested - Email Shared",
      callNotes: "Requested FOB Jaipur wholesale price list."
    },
    {
      id: "LD-1003",
      buyerName: "Lighting Plus Desk",
      role: "Showroom Manager",
      company: "Lighting Plus Showroom",
      product: "Lamps & Lighting",
      country: "United States",
      state: "Texas",
      city: "Houston",
      source: "Google Maps",
      email: "",
      phone: "+1 (281) 555-0164",
      website: "lightingplustx.com",
      emailStatus: "Unchecked",
      buyerType: "Pending",
      aiConfidence: null,
      outreachStatus: "Not Contacted",
      callStatus: "Not Called",
      callNotes: "No email on website — cold call target."
    },
    {
      id: "LD-1004",
      buyerName: "Megan Brooks",
      role: "Assistant Buyer - Home Decor",
      company: "Visual Comfort & Decor Gallery",
      product: "Home Decor",
      country: "United States",
      state: "Texas",
      city: "Austin",
      source: "LinkedIn",
      email: "mbrooks@visualdecor-us.com",
      phone: "+1 (512) 555-0177",
      website: "visualdecor-us.com",
      emailStatus: "Unchecked",
      buyerType: "Pending",
      aiConfidence: null,
      outreachStatus: "Not Contacted",
      callStatus: "Not Called",
      callNotes: ""
    },
    {
      id: "LD-1005",
      buyerName: "Daniel Patel",
      role: "Director of Sourcing",
      company: "Pacific Zen Distributors LLC",
      product: "Singing Bowls",
      country: "United States",
      state: "California",
      city: "Los Angeles",
      source: "ImportYeti",
      email: "sourcing@pacificzendist.com",
      phone: "+1 (310) 555-0115",
      website: "pacificzendist.com",
      emailStatus: "Unchecked",
      buyerType: "Pending",
      aiConfidence: null,
      outreachStatus: "Not Contacted",
      callStatus: "Not Called",
      callNotes: ""
    },
    {
      id: "LD-1006",
      buyerName: "Sarah Jenkins",
      role: "Yoga Hobbyist",
      company: "Personal Inquiry",
      product: "Singing Bowls",
      country: "United States",
      state: "California",
      city: "San Diego",
      source: "Facebook",
      email: "sarah.jenkins.yoga99@gmail.com",
      phone: "+1 (619) 555-0131",
      website: "",
      emailStatus: "Unchecked",
      buyerType: "Pending",
      aiConfidence: null,
      outreachStatus: "Not Contacted",
      callStatus: "Not Called",
      callNotes: ""
    },
    {
      id: "LD-1007",
      buyerName: "Rachel Alvarez",
      role: "Senior Buyer",
      company: "Harmony Sound & Wellness Showroom",
      product: "Singing Bowls",
      country: "United States",
      state: "Texas",
      city: "Houston",
      source: "Business Directories",
      email: "purchasing@harmonysoundhouston.com",
      phone: "+1 (713) 555-0148",
      website: "harmonysoundhouston.com",
      emailStatus: "Unchecked",
      buyerType: "Pending",
      aiConfidence: null,
      outreachStatus: "Not Contacted",
      callStatus: "Not Called",
      callNotes: "Duplicate record from Yellow Pages scrape."
    },
    {
      id: "LD-1008",
      buyerName: "Marcus Holloway",
      role: "Procurement Lead",
      company: "Empire Artisan Imports Inc.",
      product: "Home Decor",
      country: "United States",
      state: "New York",
      city: "New York City",
      source: "Trade Shows",
      email: "m.holloway@empireartisan..com",
      phone: "+1 (212) 555-0183",
      website: "empireartisan.com",
      emailStatus: "Unchecked",
      buyerType: "Pending",
      aiConfidence: null,
      outreachStatus: "Not Contacted",
      callStatus: "Voicemail",
      callNotes: "Email syntax malformed; verify over phone."
    },
    {
      id: "LD-1009",
      buyerName: "Elena Rostova",
      role: "Merchandising Buyer",
      company: "Sacred Tones Holistic Retail",
      product: "Singing Bowls",
      country: "United States",
      state: "New York",
      city: "Brooklyn",
      source: "Company Websites",
      email: "buyers@sacredtonesny.com",
      phone: "+1 (718) 555-0129",
      website: "sacredtonesny.com",
      emailStatus: "Unchecked",
      buyerType: "Pending",
      aiConfidence: null,
      outreachStatus: "Not Contacted",
      callStatus: "Not Called",
      callNotes: ""
    },
    {
      id: "LD-1010",
      buyerName: "Carlos Mendez",
      role: "Owner & Wholesaler",
      company: "Suncoast Lamps & Furnishings",
      product: "Lamps & Lighting",
      country: "United States",
      state: "Florida",
      city: "Miami",
      source: "Business Directories",
      email: "orders@suncoastlamps.com",
      phone: "+1 (305) 555-0155",
      website: "suncoastlamps.com",
      emailStatus: "Unchecked",
      buyerType: "Pending",
      aiConfidence: null,
      outreachStatus: "Not Contacted",
      callStatus: "Follow-up Required",
      callNotes: "Call back Thursday 10 AM EST."
    },
    {
      id: "LD-1011",
      buyerName: "Kevin Miller",
      role: "Individual Collector",
      company: "Self",
      product: "Lamps & Lighting",
      country: "United States",
      state: "Illinois",
      city: "Chicago",
      source: "Facebook",
      email: "kevin.miller.home@yahoo.com",
      phone: "+1 (312) 555-0199",
      website: "",
      emailStatus: "Unchecked",
      buyerType: "Pending",
      aiConfidence: null,
      outreachStatus: "Not Contacted",
      callStatus: "Not Called",
      callNotes: ""
    },
    {
      id: "LD-1012",
      buyerName: "Priya Nair",
      role: "Category Buyer",
      company: "Midwest Wellness & Spa Supply",
      product: "Singing Bowls",
      country: "United States",
      state: "Illinois",
      city: "Chicago",
      source: "LinkedIn",
      email: "pnair@midwestwellnesssupply.com",
      phone: "+1 (312) 555-0144",
      website: "midwestwellnesssupply.com",
      emailStatus: "Unchecked",
      buyerType: "Pending",
      aiConfidence: null,
      outreachStatus: "Not Contacted",
      callStatus: "Not Called",
      callNotes: ""
    },
    {
      id: "LD-1013",
      buyerName: "Daniel Patel",
      role: "Director of Sourcing",
      company: "Pacific Zen Distributors LLC",
      product: "Singing Bowls",
      country: "United States",
      state: "California",
      city: "Los Angeles",
      source: "LinkedIn",
      email: "sourcing@pacificzendist.com",
      phone: "+1 (310) 555-0115",
      website: "pacificzendist.com",
      emailStatus: "Unchecked",
      buyerType: "Pending",
      aiConfidence: null,
      outreachStatus: "Not Contacted",
      callStatus: "Not Called",
      callNotes: "Duplicate found via LinkedIn Apollo extension."
    },
    {
      id: "LD-1014",
      buyerName: "Hannah Abbott",
      role: "Vendor Coordinator",
      company: "Bay Area Handicraft Importers",
      product: "Home Decor",
      country: "United States",
      state: "California",
      city: "San Francisco",
      source: "Trade Shows",
      email: "invalid-email-format@",
      phone: "+1 (415) 555-0172",
      website: "bayareahandicrafts.com",
      emailStatus: "Unchecked",
      buyerType: "Pending",
      aiConfidence: null,
      outreachStatus: "Not Contacted",
      callStatus: "Not Called",
      callNotes: ""
    }
  ];

  const INITIAL_HISTORY = [
    {
      id: "EM-9001",
      timestamp: "2026-12-22 10:15 AM",
      recipientName: "Claire Thornton",
      company: "Austin Artisanal Living",
      email: "buying@austinartisanalliving.com",
      subject: "Wholesale Handcrafted Singing Bowls & Home Decor from India",
      attachment: "Singing_Bowls_Export_Catalog_2026.pdf",
      status: "Delivered"
    }
  ];

  function loadLeads() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LEADS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn("Could not read leads from localStorage:", e);
    }
    return JSON.parse(JSON.stringify(INITIAL_LEADS));
  }

  function saveLeads(leads) {
    try {
      localStorage.setItem(STORAGE_KEY_LEADS, JSON.stringify(leads));
    } catch (e) {
      console.warn("Could not save leads:", e);
    }
  }

  function loadHistory() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_HISTORY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn("Could not read history:", e);
    }
    return JSON.parse(JSON.stringify(INITIAL_HISTORY));
  }

  function saveHistory(history) {
    try {
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(history));
    } catch (e) {
      console.warn("Could not save history:", e);
    }
  }

  function resetAll() {
    localStorage.removeItem(STORAGE_KEY_LEADS);
    localStorage.removeItem(STORAGE_KEY_HISTORY);
    return {
      leads: JSON.parse(JSON.stringify(INITIAL_LEADS)),
      history: JSON.parse(JSON.stringify(INITIAL_HISTORY))
    };
  }

  return {
    GEO_MAP,
    PRODUCTS,
    SOURCES,
    loadLeads,
    saveLeads,
    loadHistory,
    saveHistory,
    resetAll
  };
})();
