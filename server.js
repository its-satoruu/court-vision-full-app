const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";

app.use(cors());
app.use(express.json({ limit: "15mb" }));
app.use(express.static(path.join(__dirname, "public")));

// Helper: Call Gemini Multimodal / Text API
async function callGemini(parts, requireJson = false) {
  if (!GEMINI_API_KEY) {
    throw new Error("Missing GEMINI_API_KEY in .env file");
  }

  const url = `https://googleapis.com{GEMINI_API_KEY}`;
  const body = {
    contents: [{ parts }],
    generationConfig: requireJson
      ? { responseMimeType: "application/json", temperature: 0.3 }
      : { temperature: 0.4 }
  };

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API Error: ${errText}`);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

// 1. REAL-TIME CAMERA / VIDEO FRAME BIOMECHANICS ENDPOINT
app.post("/api/analyze-drill", async (req, res) => {
  try {
    const { drillName, imageBase64, userNotes } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: "No video frame captured." });
    }

    const prompt = `You are an elite NBA skills & biomechanics coach analyzing a player performing the drill: "${drillName}".
${userNotes ? `Player's previous feeling/difficulty notes: "${userNotes}".` : ""}
Inspect the athlete's posture, footwork, joint angles, balance, and ball control in this frame.
Return strictly valid JSON with exactly these 3 string keys:
{
  "right": "1-2 precise sentences on what their body/mechanics are doing well right now.",
  "wrong": "1-2 precise sentences identifying the exact mechanical flaw visible or common at this phase.",
  "fix": "1-2 actionable, immediate biomechanical cues so they can correct it on their very next rep."
}`;

    const raw = await callGemini(
      [
        { text: prompt },
        { inline_data: { mime_type: "image/jpeg", data: imageBase64 } }
      ],
      true
    );

    res.json(JSON.parse(raw));
  } catch (err) {
    console.error(err);
    res.status(500).json({
      right: "Connect GEMINI_API_KEY in .env for live computer-vision frame tracking.",
      wrong: err.message,
      fix: "Add your free Google AI Studio API key to .env and restart the server."
    });
  }
});

// 2. 7-DAY WEAKNESS ELIMINATION & WORKOUT SCHEDULE GENERATOR
app.post("/api/build-schedule", async (req, res) => {
  try {
    const { weaknesses, currentWorkout } = req.body;
    const prompt = `You are an NBA performance director. Build a progressive 7-day basketball training schedule designed so that by Day 7, the player's stated weaknesses are corrected while integrating their current routine.
Player Weaknesses: "${weaknesses || "General ball handling and shooting consistency"}"
Current Weekly Workout: "${currentWorkout || "None provided"}"

Return strictly valid JSON as an array of 7 objects (Day 1 through Day 7):
[
  {
    "dayNumber": 1,
    "focusTitle": "Day 1: Short Focus Name",
    "drills": [
      "Drill 1 with exact sets, reps, and tempo",
      "Drill 2 with exact sets, reps, and tempo"
    ],
    "coachingCue": "Key biomechanical focus for today"
  }
]`;

    const raw = await callGemini([{ text: prompt }], true);
    res.json({ plan: JSON.parse(raw) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// 3. INBUILT CALENDAR AI COACH ENDPOINT
app.post("/api/calendar-ai", async (req, res) => {
  try {
    const { dateKey, drills, question } = req.body;
    const prompt = `You are the athlete's personal AI basketball coach inside their training calendar.
Date: ${dateKey}
Scheduled Drills & Logs: ${JSON.stringify(drills)}
Athlete's Question: "${question}"
Give a direct, high-precision, practical answer in 3-4 sentences tailored to their exact drills, logged difficulty, and how they felt.`;

    const answer = await callGemini([{ text: prompt }], false);
    res.json({ answer });
  } catch (err) {
    res.status(500).json({ answer: "Error contacting AI Coach: " + err.message });
  }
});

// 4. REAL-TIME NBA PLAYER STATS (LIVE SCOREBOARD + FULL ROSTER LOOKUP)
app.get("/api/nba-player", async (req, res) => {
  const query = (req.query.q || "").trim().toLowerCase().replace(/^#/, "");
  if (!query) return res.json({ players: [] });

  try {
    // Fetch live ESPN NBA scoreboard & active game leaders
    const sbRes = await fetch("https://espn.com");
    const sbData = await sbRes.json();
    const liveMap = new Map();

    (sbData.events || []).forEach(ev => {
      const comp = ev.competitions?.[0];
      const statusText = `${ev.status?.type?.shortDetail || "LIVE"} • ${ev.shortName || ""}`;
      (comp?.competitors || []).forEach(teamObj => {
        (teamObj.leaders || []).forEach(cat => {
          (cat.leaders || []).forEach(entry => {
            const ath = entry.athlete;
            if (!ath) return;
            const existing = liveMap.get(ath.id) || {
              id: ath.id,
              name: ath.displayName,
              jersey: ath.jersey || "N/A",
              team: teamObj.team?.displayName || "NBA",
              pos: ath.position?.abbreviation || "G/F",
              status: statusText,
              pts: "—",
              reb: "—",
              ast: "—"
            };
            if (cat.name === "points") existing.pts = entry.displayValue;
            if (cat.name === "rebounds") existing.reb = entry.displayValue;
            if (cat.name === "assists") existing.ast = entry.displayValue;
            liveMap.set(ath.id, existing);
          });
        });
      });
    });

    // Also search ESPN's complete active NBA athlete directory
    const searchRes = await fetch(
      `https://espn.com{encodeURIComponent(query)}&limit=15&mode=prefix&type=player&sport=basketball&league=nba`
    );
    const searchData = await searchRes.json();
    const results = [];

    for (const item of searchData.items || []) {
      const liveEntry = liveMap.get(item.id);
      if (liveEntry) {
        results.push(liveEntry);
      } else {
        // Fetch individual athlete bio/stats summary
        try {
          const athRes = await fetch(`https://espn.com{item.id}`);
          const athJson = await athRes.json();
          const a = athJson.athlete || {};
          const stats = a.statsSummary?.statistics || [];
          const getStat = (abbr) => stats.find(s => s.abbreviation === abbr)?.displayValue || "—";

          results.push({
            id: item.id,
            name: a.displayName || item.displayName,
            jersey: a.jersey || "—",
            team: a.team?.displayName || "NBA",
            pos: a.position?.abbreviation || "NBA",
            status: "Season Telemetry (No Live Game Right Now)",
            pts: getStat("PTS"),
            reb: getStat("REB"),
            ast: getStat("AST")
          });
        } catch (_) {}
      }
    }

    // Include any live-game players matching jersey number directly
    liveMap.forEach(p => {
      if ((p.jersey === query || p.name.toLowerCase().includes(query)) && !results.some(r => r.id === p.id)) {
        results.unshift(p);
      }
    });

    res.json({ players: results });
  } catch (err) {
    res.status(500).json({ error: err.message, players: [] });
  }
});

app.listen(PORT, () => {
  console.log(`Court Vision Pro running on http://localhost:${PORT}`);
});
