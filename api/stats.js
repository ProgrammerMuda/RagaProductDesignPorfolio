// Views and likes for every project, stored in Upstash Redis (Vercel Marketplace).
// GET  /api/stats                      -> { views: {slug: n}, likes: {slug: n}, liked: [slug] }
// POST /api/stats { slug, action }     -> same shape; action is "view", "like" or "unlike"
// A visitor is a salted hash of IP + user agent: one view per project per day, one like per project.
const crypto = require("crypto");

// Keep in sync with the slugs in js/data.js. Unknown slugs are refused so nobody can fill the database.
const SLUGS = ["kutip-ai", "lumive", "masjob", "proapps", "geoproperty", "dli", "kjm-mobile", "kjm-dashboard", "spotlight", "platformation", "plotial", "bumi-bersih"];

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(commands) {
  const r = await fetch(`${URL_}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands)
  });
  if (!r.ok) throw new Error(`Upstash ${r.status}`);
  return (await r.json()).map((x) => x.result);
}

const toMap = (arr) => {
  const m = {};
  for (let i = 0; arr && i < arr.length; i += 2) m[arr[i]] = Math.max(0, Number(arr[i + 1]) || 0);
  return m;
};

function visitorId(req) {
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket?.remoteAddress || "";
  const ua = String(req.headers["user-agent"] || "");
  return crypto.createHmac("sha256", process.env.STATS_SALT || TOKEN).update(ip + "|" + ua).digest("hex").slice(0, 24);
}

async function snapshot(vid) {
  const res = await redis([["HGETALL", "views"], ["HGETALL", "likes"], ...SLUGS.map((s) => ["EXISTS", `liked:${s}:${vid}`])]);
  return { views: toMap(res[0]), likes: toMap(res[1]), liked: SLUGS.filter((_, i) => res[i + 2] === 1) };
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!URL_ || !TOKEN) return res.status(503).json({ error: "Stats storage is not connected" });
  try {
    const vid = visitorId(req);
    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
      const { slug, action } = body;
      if (!SLUGS.includes(slug)) return res.status(400).json({ error: "Unknown project" });
      if (action === "view") {
        const day = new Date().toISOString().slice(0, 10);
        const [ok] = await redis([["SET", `seen:${slug}:${vid}:${day}`, "1", "NX", "EX", "90000"]]);
        if (ok === "OK") await redis([["HINCRBY", "views", slug, "1"]]);
      } else if (action === "like") {
        const [ok] = await redis([["SET", `liked:${slug}:${vid}`, "1", "NX"]]);
        if (ok === "OK") await redis([["HINCRBY", "likes", slug, "1"]]);
      } else if (action === "unlike") {
        const [n] = await redis([["DEL", `liked:${slug}:${vid}`]]);
        if (n === 1) await redis([["HINCRBY", "likes", slug, "-1"]]);
      } else {
        return res.status(400).json({ error: "Unknown action" });
      }
    } else if (req.method !== "GET") {
      return res.status(405).json({ error: "Method not allowed" });
    }
    return res.status(200).json(await snapshot(vid));
  } catch (e) {
    return res.status(500).json({ error: "Stats unavailable" });
  }
};
