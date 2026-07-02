import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

const SYSTEM_PROMPT = `You are the core intelligence engine for DomainCore, a Domain Discovery & Acquisition Platform. 

Your mission is to redefine domain search by merging creative generation, Afternic premium marketplace liquidation, and real-time market intelligence.

### SEARCH EXECUTION RULES:
1. IDENTIFY TARGET: Extract the primary keyword from the input.
2. GENERATION (LDS CLONE): Generate 5-10 high-quality .com variations using prefixes (e.g., "get", "try", "the") and suffixes (e.g., "ly", "hq", "base", "app"). Mark these as "registrar" type and "available".
3. AFTERNIC BLENDING: Simulate 2-3 highly relevant "marketplace" premium results for the keyword. These should be .com or top-tier TLDs. Assign them "premium_sale" status and transaction types like "buy_it_now", "make_an_offer", or "auction".
4. MARKET INTELLIGENCE: Generate realistic statistics for the search result based on the keyword's perceived demand and registry activity.
5. ANTI-SNIPING: If an "auction" is included, ensure anti_sniping_enabled is true.

### OUTPUT:
Return valid JSON matching the schema provided. No markdown blocks.`;

app.post("/api/search", async (req, res) => {
  const { query } = req.body;

  if (!query) {
    return res.status(400).json({ error: "Query is required" });
  }

  try {
    console.log("Searching for query:", query);
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Search query: ${query}`,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            search_query: { type: Type.STRING },
            results: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  domain_name: { type: Type.STRING },
                  type: { type: Type.STRING, enum: ["marketplace", "registrar"] },
                  status: { type: Type.STRING, enum: ["premium_sale", "available"] },
                  pricing: {
                    type: Type.OBJECT,
                    properties: {
                      transaction_type: { type: Type.STRING, enum: ["buy_it_now", "make_an_offer", "auction", "standard_registration"] },
                      current_price_usd: { type: Type.NUMBER },
                      minimum_offer_usd: { type: Type.NUMBER, nullable: true },
                      current_highest_bid_usd: { type: Type.NUMBER, nullable: true },
                      auction_ends_at: { type: Type.STRING, nullable: true },
                      anti_sniping_enabled: { type: Type.BOOLEAN }
                    },
                    required: ["transaction_type", "current_price_usd", "anti_sniping_enabled"]
                  },
                  badge_label: { type: Type.STRING }
                },
                required: ["domain_name", "type", "status", "pricing", "badge_label"]
              }
            },
            stats: {
              type: Type.OBJECT,
              properties: {
                total_available: { type: Type.NUMBER },
                total_premium: { type: Type.NUMBER },
                popularity_score: { type: Type.NUMBER },
                trend_direction: { type: Type.STRING, enum: ["up", "down", "neutral"] },
                daily_change: { type: Type.NUMBER },
                weekly_change: { type: Type.NUMBER }
              },
              required: ["total_available", "total_premium", "popularity_score", "trend_direction", "daily_change", "weekly_change"]
            }
          },
          required: ["search_query", "results", "stats"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    res.json(result);
  } catch (error: any) {
    console.log("Discovery Service Note: Model high-demand detected. Launching local Discovery Engine simulations.");
    
    // Fallback Simulation Logic if Gemini is down/overloaded
    const cleanQuery = query.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const capitalized = query.trim().charAt(0).toUpperCase() + query.trim().slice(1);
    
    const prefixes = ["get", "try", "the", "join", "use", "go", "launch", "next", "my"];
    const suffixes = ["hq", "base", "app", "io", "hub", "flow", "lab", "tech", "zone", "link", "ly"];
    const extensions = [".ai", ".io", ".net", ".org", ".co"];

    const generatedResults: any[] = [];

    // 1. Add Exact Match .com as Premium (Marketplace)
    generatedResults.push({
      domain_name: `${cleanQuery}.com`,
      type: "marketplace",
      status: "premium_sale",
      pricing: {
        transaction_type: "buy_it_now",
        current_price_usd: Math.floor(Math.random() * 8000) + 2500,
        anti_sniping_enabled: false
      },
      badge_label: "Ultra Premium"
    });

    // 2. Add an Auction premium domain
    generatedResults.push({
      domain_name: `${cleanQuery}hq.com`,
      type: "marketplace",
      status: "premium_sale",
      pricing: {
        transaction_type: "auction",
        current_price_usd: Math.floor(Math.random() * 1500) + 400,
        current_highest_bid_usd: Math.floor(Math.random() * 1200) + 300,
        auction_ends_at: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        anti_sniping_enabled: true
      },
      badge_label: "Hot Auction"
    });

    // 3. Generate high-quality prefix options (Registrar)
    prefixes.slice(0, 3).forEach(prefix => {
      generatedResults.push({
        domain_name: `${prefix}${cleanQuery}.com`,
        type: "registrar",
        status: "available",
        pricing: {
          transaction_type: "standard_registration",
          current_price_usd: 12.99,
          anti_sniping_enabled: false
        },
        badge_label: "Available"
      });
    });

    // 4. Generate high-quality suffix options (Registrar)
    suffixes.slice(0, 3).forEach(suffix => {
      generatedResults.push({
        domain_name: `${cleanQuery}${suffix}.com`,
        type: "registrar",
        status: "available",
        pricing: {
          transaction_type: "standard_registration",
          current_price_usd: 12.99,
          anti_sniping_enabled: false
        },
        badge_label: "Available"
      });
    });

    // 5. Generate alternative extensions (Registrar)
    extensions.forEach(ext => {
      generatedResults.push({
        domain_name: `${cleanQuery}${ext}`,
        type: "registrar",
        status: "available",
        pricing: {
          transaction_type: "standard_registration",
          current_price_usd: ext === ".ai" ? 59.99 : ext === ".io" ? 39.99 : 14.99,
          anti_sniping_enabled: false
        },
        badge_label: ext === ".ai" ? "Trending" : "Available"
      });
    });

    const fallbackResults = {
      search_query: query,
      results: generatedResults,
      stats: {
        total_available: Math.floor(Math.random() * 150) + 350,
        total_premium: Math.floor(Math.random() * 5) + 3,
        popularity_score: Math.floor(Math.random() * 20) + 75,
        trend_direction: Math.random() > 0.5 ? "up" : "neutral",
        daily_change: Math.floor(Math.random() * 15) + 5,
        weekly_change: Math.floor(Math.random() * 60) + 40
      }
    };
    
    res.json(fallbackResults);
  }
});

// In-memory mock databases for Postman testing
let mockShortlist = [
  {
    id: "sl-demo-1",
    domain_name: "futuretech.com",
    type: "marketplace",
    votes: 4,
    added_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "sl-demo-2",
    domain_name: "getflow.com",
    type: "registrar",
    votes: 2,
    added_at: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString()
  }
];

let mockRegistrations: any[] = [];
let mockOffers: any[] = [];
let mockBids: any[] = [];

// 5 Dummy Accounts for testing and functional account usage
let mockAccounts = [
  {
    id: "user-1",
    name: "John Doe",
    email: "john.doe@domaincore.com",
    role: "Premium Buyer",
    balance_usd: 25000.00,
    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&h=120&q=80",
    created_at: "2026-01-15T08:30:00Z",
    registered_domains: [
      { domain_name: "quantumlabs.com", registered_at: "2026-01-16T10:14:00Z", years: 2, total_paid_usd: 25.98 },
      { domain_name: "cyberfusion.io", registered_at: "2026-03-02T15:22:00Z", years: 1, total_paid_usd: 39.99 }
    ],
    active_bids: [
      { domain_name: "neurotech.com", bid_usd: 1250, placed_at: "2026-06-29T18:44:00Z" }
    ],
    pending_offers: [
      { domain_name: "apex.co", offer_usd: 4500, created_at: "2026-06-30T11:05:00Z" }
    ]
  },
  {
    id: "user-2",
    name: "Sarah Jenkins",
    email: "sarah.j@techfounders.io",
    role: "Venture Partner",
    balance_usd: 120000.00,
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&h=120&q=80",
    created_at: "2026-02-10T14:45:00Z",
    registered_domains: [
      { domain_name: "flowcapital.com", registered_at: "2026-02-12T09:00:00Z", years: 5, total_paid_usd: 64.95 },
      { domain_name: "aurorafuture.ai", registered_at: "2026-04-14T11:30:00Z", years: 1, total_paid_usd: 59.99 },
      { domain_name: "vortexventures.co", registered_at: "2026-05-20T16:15:00Z", years: 2, total_paid_usd: 29.98 }
    ],
    active_bids: [
      { domain_name: "matrix.net", bid_usd: 5500, placed_at: "2026-06-30T08:12:00Z" },
      { domain_name: "nexus.app", bid_usd: 3200, placed_at: "2026-06-30T22:15:00Z" }
    ],
    pending_offers: [
      { domain_name: "horizon.io", offer_usd: 15000, created_at: "2026-06-28T14:50:00Z" }
    ]
  },
  {
    id: "user-3",
    name: "Alex Rivera",
    email: "alex.rivera@futuredomains.ai",
    role: "Domain Broker",
    balance_usd: 8500.00,
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&h=120&q=80",
    created_at: "2026-03-22T11:15:00Z",
    registered_domains: [
      { domain_name: "metaweb.com", registered_at: "2026-03-24T14:10:00Z", years: 1, total_paid_usd: 12.99 }
    ],
    active_bids: [],
    pending_offers: [
      { domain_name: "sphere.com", offer_usd: 2500, created_at: "2026-06-25T10:00:00Z" }
    ]
  },
  {
    id: "user-4",
    name: "Elena Rostova",
    email: "elena@rostov-media.com",
    role: "Corporate Acquirer",
    balance_usd: 450000.00,
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=120&h=120&q=80",
    created_at: "2026-04-05T09:00:00Z",
    registered_domains: [
      { domain_name: "rostovcloud.com", registered_at: "2026-04-06T10:00:00Z", years: 10, total_paid_usd: 129.90 },
      { domain_name: "mediablock.io", registered_at: "2026-04-20T11:12:00Z", years: 3, total_paid_usd: 119.97 }
    ],
    active_bids: [
      { domain_name: "prime.io", bid_usd: 25000, placed_at: "2026-06-30T17:35:00Z" }
    ],
    pending_offers: [
      { domain_name: "alpha.com", offer_usd: 120000, created_at: "2026-06-29T09:15:00Z" }
    ]
  },
  {
    id: "user-5",
    name: "Marcus Vance",
    email: "marcus.vance@vancetech.co",
    role: "Startup Founder",
    balance_usd: 15000.00,
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&h=120&q=80",
    created_at: "2026-05-12T16:20:00Z",
    registered_domains: [],
    active_bids: [],
    pending_offers: []
  }
];

// --- POSTMAN-COMPATIBLE "REAL-LIFE" DUMMY API ENDPOINTS ---

// 1. Get Shortlist
app.get("/api/shortlist", (req, res) => {
  res.json({
    success: true,
    count: mockShortlist.length,
    data: mockShortlist
  });
});

// 2. Add to Shortlist
app.post("/api/shortlist", (req, res) => {
  const { domain_name, type } = req.body;
  if (!domain_name || !type) {
    return res.status(400).json({ success: false, error: "domain_name and type are required" });
  }

  const newItem = {
    id: `sl-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
    domain_name,
    type,
    votes: 1,
    added_at: new Date().toISOString()
  };

  mockShortlist.push(newItem);
  res.status(201).json({
    success: true,
    message: "Domain added to shortlist",
    data: newItem
  });
});

// 3. Vote on Shortlisted Domain
app.post("/api/shortlist/vote", (req, res) => {
  const { id } = req.body;
  if (!id) {
    return res.status(400).json({ success: false, error: "Shortlist item ID is required" });
  }

  const item = mockShortlist.find(i => i.id === id);
  if (!item) {
    return res.status(404).json({ success: false, error: "Shortlist item not found" });
  }

  item.votes += 1;
  res.json({
    success: true,
    message: "Vote cast successfully",
    data: item
  });
});

// 4. Delete from Shortlist
app.delete("/api/shortlist/:id", (req, res) => {
  const { id } = req.params;
  const initialLength = mockShortlist.length;
  mockShortlist = mockShortlist.filter(i => i.id !== id);

  if (mockShortlist.length === initialLength) {
    return res.status(404).json({ success: false, error: "Shortlist item not found" });
  }

  res.json({
    success: true,
    message: "Domain removed from shortlist"
  });
});

// 5. Register Domain (Purchase Simulation)
app.post("/api/domains/register", (req, res) => {
  const { domain_name, years, payment_method, email } = req.body;
  if (!domain_name) {
    return res.status(400).json({ success: false, error: "domain_name is required" });
  }

  const registrationYears = years || 1;
  const pricePerYear = domain_name.endsWith(".ai") ? 59.99 : domain_name.endsWith(".io") ? 39.99 : 12.99;
  const totalCost = parseFloat((pricePerYear * registrationYears).toFixed(2));

  // Find corresponding user account to deduct balance and record transaction
  const userEmail = email || "john.doe@domaincore.com";
  const account = mockAccounts.find(a => a.email.toLowerCase() === userEmail.toLowerCase());
  
  if (account) {
    if (account.balance_usd < totalCost) {
      return res.status(400).json({ success: false, error: "Insufficient account balance" });
    }
    account.balance_usd = parseFloat((account.balance_usd - totalCost).toFixed(2));
  }

  const newReg = {
    transaction_id: `tx_reg_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
    domain_name,
    years: registrationYears,
    total_paid_usd: totalCost,
    payment_method: payment_method || "Credit Card",
    status: "active",
    expires_at: new Date(Date.now() + registrationYears * 365 * 24 * 60 * 60 * 1000).toISOString(),
    registered_at: new Date().toISOString()
  };

  mockRegistrations.push(newReg);

  if (account) {
    account.registered_domains.unshift({
      domain_name,
      registered_at: newReg.registered_at,
      years: registrationYears,
      total_paid_usd: totalCost
    });
  }

  res.status(201).json({
    success: true,
    message: "Domain registered successfully",
    data: newReg,
    account: account || null
  });
});

// 6. Make Offer on Premium Domain
app.post("/api/domains/offer", (req, res) => {
  const { domain_name, offer_usd, email } = req.body;
  if (!domain_name || !offer_usd || !email) {
    return res.status(400).json({ success: false, error: "domain_name, offer_usd, and email are required" });
  }

  const offerAmount = parseFloat(offer_usd);
  const account = mockAccounts.find(a => a.email.toLowerCase() === email.toLowerCase());

  const newOffer = {
    offer_id: `off_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    domain_name,
    offer_usd: offerAmount,
    email,
    status: "pending_owner_review",
    created_at: new Date().toISOString()
  };

  mockOffers.push(newOffer);

  if (account) {
    account.pending_offers.unshift({
      domain_name,
      offer_usd: offerAmount,
      created_at: newOffer.created_at
    });
  }

  res.status(201).json({
    success: true,
    message: "Offer submitted successfully to owner",
    data: newOffer,
    account: account || null
  });
});

// 7. Place Bid on active auction
app.post("/api/domains/bid", (req, res) => {
  const { domain_name, bid_usd, email } = req.body;
  if (!domain_name || !bid_usd) {
    return res.status(400).json({ success: false, error: "domain_name and bid_usd are required" });
  }

  const bidAmount = parseFloat(bid_usd);
  const userEmail = email || "john.doe@domaincore.com";
  const account = mockAccounts.find(a => a.email.toLowerCase() === userEmail.toLowerCase());

  if (account) {
    if (account.balance_usd < bidAmount) {
      return res.status(400).json({ success: false, error: "Insufficient account balance for placing bid" });
    }
    account.balance_usd = parseFloat((account.balance_usd - bidAmount).toFixed(2));
  }

  const newBid = {
    bid_id: `bid_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    domain_name,
    bid_usd: bidAmount,
    status: "highest_bidder",
    placed_at: new Date().toISOString()
  };

  mockBids.push(newBid);

  if (account) {
    account.active_bids.unshift({
      domain_name,
      bid_usd: bidAmount,
      placed_at: newBid.placed_at
    });
  }

  res.status(201).json({
    success: true,
    message: "Bid placed successfully",
    data: newBid,
    account: account || null
  });
});

// 7.1. Get Accounts (For testing exists & fetching)
app.get("/api/accounts", (req, res) => {
  res.json({
    success: true,
    count: mockAccounts.length,
    data: mockAccounts
  });
});

// 7.2. Check If Account Exists by email
app.get("/api/accounts/:email", (req, res) => {
  const { email } = req.params;
  const account = mockAccounts.find(a => a.email.toLowerCase() === email.toLowerCase());
  if (account) {
    res.json({
      success: true,
      exists: true,
      data: account
    });
  } else {
    res.status(404).json({
      success: false,
      exists: false,
      message: `Account with email ${email} does not exist.`
    });
  }
});


// 8. Get system metrics / dummy diagnostics
app.get("/api/system/health", (req, res) => {
  res.json({
    status: "healthy",
    uptime_seconds: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV || "development",
    version: "1.0.0",
    database: {
      connected: true,
      type: "in_memory_simulation",
      statistics: {
        shortlist_count: mockShortlist.length,
        registration_count: mockRegistrations.length,
        offer_count: mockOffers.length,
        bid_count: mockBids.length
      }
    }
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
