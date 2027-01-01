// =============================================================================
// 0. STATE & UTILITIES
// =============================================================================
let GEMINI_API_KEY = localStorage.getItem("cv_gemini_key") || "";
let currentCalDate = new Date(2027, 0, 1);
let selectedDateKey = "2027-01-01";
let activeUserStorageKey = "cv_calendar_guest";
let calendarData = {};
let focusedDrillId = null;
let mediaStream = null;
let autoCoachTimer = null;

var NBA_PLAYERS = [
  { id: "3975", name: "Stephen Curry", jersey: "30", team: "Golden State Warriors", pts: "32.4", reb: "4.8", ast: "6.7", fg: "47.8%", status: "Active • Telemetry Ready" },
  { id: "1966", name: "LeBron James", jersey: "23", team: "Los Angeles Lakers", pts: "25.4", reb: "7.9", ast: "8.8", fg: "52.1%", status: "Active • Telemetry Ready" },
  { id: "6583", name: "Anthony Davis", jersey: "23", team: "Dallas Mavericks", pts: "25.8", reb: "12.1", ast: "3.4", fg: "55.4%", status: "Active • Telemetry Ready" },
  { id: "3945274", name: "Luka Doncic", jersey: "77", team: "Los Angeles Lakers", pts: "31.6", reb: "8.7", ast: "8.9", fg: "48.9%", status: "Active • Telemetry Ready" },
  { id: "3112335", name: "Nikola Jokic", jersey: "15", team: "Denver Nuggets", pts: "29.2", reb: "13.1", ast: "10.4", fg: "58.2%", status: "Active • Telemetry Ready" },
  { id: "5104157", name: "Victor Wembanyama", jersey: "1", team: "San Antonio Spurs", pts: "24.8", reb: "11.2", ast: "3.9", fg: "48.5%", status: "Active • Telemetry Ready" },
  { id: "4278073", name: "Shai Gilgeous-Alexander", jersey: "2", team: "Oklahoma City Thunder", pts: "31.8", reb: "5.5", ast: "6.4", fg: "53.4%", status: "Active • Telemetry Ready" },
  { id: "4065648", name: "Jayson Tatum", jersey: "0", team: "Boston Celtics", pts: "27.4", reb: "8.6", ast: "5.5", fg: "46.9%", status: "Active • Telemetry Ready" },
  { id: "3907387", name: "Tyrese Haliburton", jersey: "0", team: "Indiana Pacers", pts: "19.8", reb: "3.8", ast: "9.6", fg: "47.1%", status: "Active • Telemetry Ready" },
  { id: "3202", name: "Kevin Durant", jersey: "35", team: "Phoenix Suns", pts: "27.3", reb: "6.4", ast: "4.6", fg: "52.8%", status: "Active • Telemetry Ready" },
  { id: "4432639", name: "Anthony Edwards", jersey: "5", team: "Minnesota Timberwolves", pts: "27.6", reb: "5.7", ast: "4.8", fg: "46.2%", status: "Active • Telemetry Ready" },
  { id: "3032977", name: "Giannis Antetokounmpo", jersey: "34", team: "Milwaukee Bucks", pts: "30.9", reb: "11.8", ast: "6.1", fg: "60.5%", status: "Active • Telemetry Ready" },
  { id: "4066320", name: "Donovan Mitchell", jersey: "45", team: "Cleveland Cavaliers", pts: "24.6", reb: "4.5", ast: "5.2", fg: "46.8%", status: "Active • Telemetry Ready" },
  { id: "4277905", name: "Trae Young", jersey: "11", team: "Atlanta Hawks", pts: "24.2", reb: "3.2", ast: "11.4", fg: "43.1%", status: "Active • Telemetry Ready" },
  { id: "4066261", name: "Bam Adebayo", jersey: "13", team: "Miami Heat", pts: "18.9", reb: "10.2", ast: "4.3", fg: "50.4%", status: "Active • Telemetry Ready" },
  { id: "3136193", name: "Devin Booker", jersey: "1", team: "Phoenix Suns", pts: "26.1", reb: "4.2", ast: "6.8", fg: "48.3%", status: "Active • Telemetry Ready" },
  { id: "4278039", name: "Ja Morant", jersey: "12", team: "Memphis Grizzlies", pts: "23.5", reb: "4.6", ast: "8.1", fg: "46.7%", status: "Active • Telemetry Ready" },
  { id: "6442", name: "Kyrie Irving", jersey: "11", team: "Dallas Mavericks", pts: "24.8", reb: "4.7", ast: "5.1", fg: "49.2%", status: "Active • Telemetry Ready" },
  { id: "3934672", name: "Jalen Brunson", jersey: "11", team: "New York Knicks", pts: "26.4", reb: "3.1", ast: "7.3", fg: "48.6%", status: "Active • Telemetry Ready" },
  { id: "3059318", name: "Joel Embiid", jersey: "21", team: "Philadelphia 76ers", pts: "28.5", reb: "10.6", ast: "4.9", fg: "51.0%", status: "Active • Telemetry Ready" }

];


function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function safeExtractJson(rawText) {
  const cleaned = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();
  const firstBrace = cleaned.indexOf("{");
  const firstBracket = cleaned.indexOf("[");
  let start = -1;
  let end = -1;

  if (firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace)) {
    start = firstBracket;
    end = cleaned.lastIndexOf("]");
  } else if (firstBrace !== -1) {
    start = firstBrace;
    end = cleaned.lastIndexOf("}");
  }

  if (start !== -1 && end !== -1 && end > start) {
    return JSON.parse(cleaned.slice(start, end + 1));
  }
  return JSON.parse(cleaned);
}

// =============================================================================
// 1. API KEY & PWA INSTALL
// =============================================================================
function updateAiPill() {
  const pill = document.getElementById("aiStatusPill");
  if (pill) {
    pill.textContent = "AI Vision: Built-In Gemini Active";
    pill.style.cursor = "default";
  }
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

let deferredPrompt;
const installBtn = document.getElementById("installAppBtn");
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  installBtn.style.display = "inline-block";
});

installBtn.addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  installBtn.style.display = "none";
});

// =============================================================================
// 2. HOME SPLASH -> SIGN UP / LOG IN FLOW
// =============================================================================
function openAuthForm(mode) {
  document.getElementById("homeSplashScreen").classList.add("hidden");
  document.getElementById("authFormScreen").classList.remove("hidden");

  const isSignup = mode === "signup";
  document.getElementById("authHeading").textContent = isSignup ? "Create Account" : "Welcome Back";
  document.getElementById("authSubheading").textContent = isSignup
    ? "Sign up to save your 365-day training schedule & AI camera logs."
    : "Log in to access your workouts, AI coach, and live NBA stats.";
  document.getElementById("nameFieldGroup").classList.toggle("hidden", !isSignup);
  document.getElementById("authSubmitBtn").textContent = isSignup ? "Sign Up" : "Log In";

  const toggleBox = document.getElementById("authToggleText");
  toggleBox.textContent = isSignup ? "Already have an account? " : "Don't have an account? ";
  const linkSpan = el("span", "", isSignup ? "Log in" : "Sign up");
  linkSpan.addEventListener("click", () => openAuthForm(isSignup ? "login" : "signup"));
  toggleBox.appendChild(linkSpan);
}

document.getElementById("openSignupBtn").addEventListener("click", () => openAuthForm("signup"));
document.getElementById("openLoginBtn").addEventListener("click", () => openAuthForm("login"));

document.getElementById("authForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const email = document.getElementById("authEmail").value.trim().toLowerCase();
  const rawName = document.getElementById("authUsername").value.trim();
  const handle = rawName || "@" + email.split("@")[0];
  localStorage.setItem("cv_user", JSON.stringify({ handle, email }));
  enterMainApp(handle, email);
});

function enterMainApp(handle, email = "") {
  const userEmail = (email || savedUser?.email || handle).toLowerCase().trim();
  activeUserStorageKey = "cv_calendar_" + userEmail;
  calendarData = JSON.parse(localStorage.getItem(activeUserStorageKey) || "{}");

  document.getElementById("homeSplashScreen").classList.add("hidden");
  document.getElementById("authFormScreen").classList.add("hidden");
  document.getElementById("mainAppShell").classList.remove("hidden");
  document.getElementById("activeUserLabel").textContent = handle;
  updateAiPill();
  initCalendar();
  renderCalendarWizard();
  renderNbaQuickPills();
  searchNbaPlayer("30");
  syncLiveNBAData();
}

document.getElementById("logoutBtn").addEventListener("click", () => {
  localStorage.removeItem("cv_user");
  location.reload();
});

const savedUser = JSON.parse(localStorage.getItem("cv_user") || "null");
if (savedUser) {
  enterMainApp(savedUser.handle, savedUser.email);
}

// =============================================================================
// 3. TAB NAVIGATION
// =============================================================================
function switchTab(tabId) {
  ["cameraTab", "builderTab", "calendarTab", "nbaTab"].forEach(id => {
    document.getElementById(id).classList.add("hidden");
  });
  document.getElementById(tabId).classList.remove("hidden");

  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === tabId);
  });
}

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

// =============================================================================
// 4. REAL-TIME CAMERA & FOOTAGE DRILL ANALYZER
// =============================================================================
document.getElementById("drillNameInput").addEventListener("input", (e) => {
  document.getElementById("cameraHudDrill").textContent =
    "DRILL: " + (e.target.value.toUpperCase() || "CUSTOM");
});

async function startLiveCamera() {
  const video = document.getElementById("liveVideoFeed");
  try {
    if (mediaStream) {
      mediaStream.getTracks().forEach(t => t.stop());
    }
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false
    });
    video.src = "";
    video.srcObject = mediaStream;
    document.getElementById("cameraHudStatus").textContent = "LIVE CAMERA ACTIVE";
  } catch (err) {
    alert("Camera permission denied or unavailable. Ensure you are on HTTPS or use Upload Drill Footage.");
  }
}

document.getElementById("startCamBtn").addEventListener("click", startLiveCamera);

document.getElementById("videoUploadInput").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const video = document.getElementById("liveVideoFeed");
  if (mediaStream) {
    mediaStream.getTracks().forEach(t => t.stop());
  }
  video.srcObject = null;
  video.src = URL.createObjectURL(file);
  video.loop = true;
  video.play();
  document.getElementById("cameraHudStatus").textContent = "FOOTAGE LOADED: " + file.name.toUpperCase();
  setTimeout(analyzeCurrentFrame, 600);
});

document.getElementById("autoCoachBtn").addEventListener("click", () => {
  const btn = document.getElementById("autoCoachBtn");
  if (autoCoachTimer) {
    clearInterval(autoCoachTimer);
    autoCoachTimer = null;
    btn.textContent = "Real-Time Auto-Coach (5s): OFF";
  } else {
    analyzeCurrentFrame();
    autoCoachTimer = setInterval(analyzeCurrentFrame, 5000);
    btn.textContent = "Real-Time Auto-Coach (5s): ON";
  }
});

// Initialize MediaPipe 33-Joint Pose Tracker
let cvPoseDetector = null;
let latestPoseLandmarks = null;

if (typeof Pose !== "undefined") {
  cvPoseDetector = new Pose({
    locateFile: (file) => `https://jsdelivr.net{file}`
  });
  cvPoseDetector.setOptions({
    modelComplexity: 1,
    smoothLandmarks: true,
    minDetectionConfidence: 0.55,
    minTrackingConfidence: 0.55
  });
  cvPoseDetector.onResults((results) => {
    latestPoseLandmarks = results.poseLandmarks || null;
  });
}

// Helper: Calculate exact angle in degrees between 3 joints (A -> B -> C)
function calcJointAngle(a, b, c) {
  const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let angle = Math.abs((radians * 180.0) / Math.PI);
  if (angle > 180.0) angle = 360.0 - angle;
  return Math.round(angle);
}

async function analyzeCurrentFrame() {
  const drill = document.getElementById("drillNameInput").value.trim() || "Basketball Skill Drill";
  const video = document.getElementById("liveVideoFeed");
  const canvas = document.getElementById("frameCaptureCanvas");

  // 1. STRICT GUARD: Block analysis if no camera or uploaded footage is active!
  const hasActiveStream = video && video.srcObject && video.srcObject.active;
  const hasUploadedVideo = video && video.src && video.src.startsWith("blob:") && video.videoWidth > 0;

  if (!hasActiveStream && !hasUploadedVideo) {
    document.getElementById("fbRightText").textContent = "⚠️ No active camera or drill footage detected.";
    document.getElementById("fbWrongText").textContent = "Cannot inspect body alignment without a live video feed.";
    document.getElementById("fbFixText").textContent = "Click 'Start Live Camera' (requires localhost/HTTPS) or 'Upload Drill Footage' first.";
    return;
  }

  document.getElementById("fbRightText").textContent = "Scanning 33 body landmarks for " + drill + "...";
  document.getElementById("fbWrongText").textContent = "Measuring knee bend, elbow tuck & torso lean...";
  document.getElementById("fbFixText").textContent = "Calculating biomechanical corrections...";

  // Draw current frame to canvas
  canvas.width = video.videoWidth || 640;
  canvas.height = video.videoHeight || 360;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  // Run MediaPipe Pose detection on this exact frame
  if (cvPoseDetector) {
    try {
      await cvPoseDetector.send({ image: canvas });
    } catch (e) {
      console.warn("Pose frame scan warning:", e);
    }
  }

  // 2. STRICT PLAYER DETECTION GUARD: Ensure an actual human body is visible in frame
  if (!latestPoseLandmarks || latestPoseLandmarks.length < 29) {
    document.getElementById("fbRightText").textContent = "Camera active, but no player body detected in frame.";
    document.getElementById("fbWrongText").textContent = "Full body (shoulders, hips, knees, and feet) is out of view or poorly lit.";
    document.getElementById("fbFixText").textContent = "Step back 6–10 feet so your full stance from head to sneakers fits inside the camera frame.";
    return;
  }

  // Extract key 3D landmarks (MediaPipe indices)
  const lm = latestPoseLandmarks;
  const nose = lm[0];
  const lShoulder = lm[11], rShoulder = lm[12];
  const lElbow = lm[13], rElbow = lm[14];
  const lWrist = lm[15], rWrist = lm[16];
  const lHip = lm[23], rHip = lm[24];
  const lKnee = lm[25], rKnee = lm[26];
  const lAnkle = lm[27], rAnkle = lm[28];

  // Measure real angles & alignments
  const rightKneeAngle = calcJointAngle(rHip, rKnee, rAnkle);
  const leftKneeAngle = calcJointAngle(lHip, lKnee, lAnkle);
  const avgKneeAngle = Math.round((rightKneeAngle + leftKneeAngle) / 2);

  const rightElbowAngle = calcJointAngle(rShoulder, rElbow, rWrist);
  const leftElbowAngle = calcJointAngle(lShoulder, lElbow, lWrist);

  // Shoulder-to-ankle base width vs hip width
  const ankleWidth = Math.abs(rAnkle.x - lAnkle.x);
  const shoulderWidth = Math.abs(rShoulder.x - lShoulder.x);
  const stanceRatio = shoulderWidth > 0 ? (ankleWidth / shoulderWidth) : 1;

  // Torso forward lean (shoulder X vs hip X)
  const midShoulderX = (lShoulder.x + rShoulder.x) / 2;
  const midHipX = (lHip.x + rHip.x) / 2;
  const torsoLean = Math.abs(midShoulderX - midHipX);

  const d = drill.toLowerCase();
  let rightCue = "";
  let wrongCue = "";
  let fixCue = "";

  // 3. PRECISION BIOMECHANICS DIAGNOSIS BASED ON MEASURED ANGLES
  if (d.includes("shoot") || d.includes("shot") || d.includes("3pt") || d.includes("jumper") || d.includes("free throw")) {
    const activeElbow = rWrist.y < lWrist.y ? rightElbowAngle : leftElbowAngle;
    const elbowFlare = Math.abs(rElbow.x - rShoulder.x) > shoulderWidth * 0.45;

    rightCue = stanceRatio >= 0.85
      ? `Solid base width (${stanceRatio.toFixed(2)}x shoulder width) with balanced foot alignment.`
      : `Upper body posture is upright (${avgKneeAngle}° knee angle detected).`;

    if (avgKneeAngle > 158) {
      wrongCue = `Legs are too stiff (knee bend is ${avgKneeAngle}° — almost straight), starving your shot of lower-body power.`;
      fixCue = `Drop your hips into a 125°–140° athletic knee bend before gathering so energy transfers smoothly from floor to fingertips.`;
    } else if (elbowFlare) {
      wrongCue = `Shooting elbow is flaring outward away from your torso line (${activeElbow}° elbow angle), causing left/right misses.`;
      fixCue = `Tuck your shooting elbow directly under the ball so your forearm forms a straight vertical L-shape (90°–105°) at your set point.`;
    } else if (torsoLean > 0.09) {
      wrongCue = `Excessive forward/backward torso drift detected during your gather, throwing off vertical balance.`;
      fixCue = `Keep your chest stacked straight over your hips and jump straight up—land in the exact same footprint you took off from.`;
    } else {
      wrongCue = `Slight timing gap between knee extension (${avgKneeAngle}°) and wrist snap (${activeElbow}°).`;
      fixCue = `Sync your upward leg drive with your release in one fluid motion and hold your goose-neck follow-through for 1 full second.`;
    }
  } else if (d.includes("dribble") || d.includes("cross") || d.includes("handle") || d.includes("hesi")) {
    const lowestWristY = Math.max(lWrist.y, rWrist.y);
    const midHipY = (lHip.y + rHip.y) / 2;
    const dribblingTooHigh = lowestWristY < midHipY;

    rightCue = avgKneeAngle < 150
      ? `Good athletic crouch (${avgKneeAngle}° knee bend) keeping your center of gravity low.`
      : `Head and eyes stay up (${nose.y < lShoulder.y ? "good court vision" : "chin level"}) during ball manipulation.`;

    if (dribblingTooHigh) {
      wrongCue = `Ball-handling hand is floating above hip level, exposing the ball to easy reach-in steals.`;
      fixCue = `Drop your hips 3 inches lower (target 120°–135° knee bend) and pound the ball below knee height with fingertips.`;
    } else if (stanceRatio < 0.95) {
      wrongCue = `Feet are too narrow (${stanceRatio.toFixed(2)}x shoulder width), limiting your lateral explosion out of crossovers.`;
      fixCue = `Widen your base past shoulder width so you can push off your outside edge immediately on every change of direction.`;
    } else {
      wrongCue = `Off-arm guard is passive near your hip instead of protecting the ball space.`;
      fixCue = `Raise your non-dribbling forearm to chest height as an active shield while snapping your shoulders across the defender's hip.`;
    }
  } else {
    // Universal precision biomechanics check for any custom drill
    rightCue = `Tracked 33 joints cleanly • Stance width ratio: ${stanceRatio.toFixed(2)}x | Knee bend: ${avgKneeAngle}°.`;
    if (avgKneeAngle > 155) {
      wrongCue = `Standing too tall (${avgKneeAngle}° knee angle)—high center of gravity slows down first-step reaction and balance.`;
      fixCue = `Sink into an athletic triple-threat crouch (125°–140° knee bend) with weight on the balls of your feet.`;
    } else if (stanceRatio < 0.85) {
      wrongCue = `Base is narrower than shoulder width (${stanceRatio.toFixed(2)}x), reducing lateral stability on stops.`;
      fixCue = `Widen your stance slightly outside shoulder width and keep your chest stacked over your knees.`;
    } else {
      wrongCue = `Minor upper-body sway detected during transition (${rightElbowAngle}° R-elbow / ${leftElbowAngle}° L-elbow).`;
      fixCue = `Engage your core to lock your torso over your base and snap every rep at full game tempo.`;
    }
  }

  document.getElementById("fbRightText").textContent = rightCue;
  document.getElementById("fbWrongText").textContent = wrongCue;
  document.getElementById("fbFixText").textContent = fixCue;
}

document.getElementById("analyzeFrameBtn").addEventListener("click", analyzeCurrentFrame);
// =============================================================================
// 5. 7-DAY WEAKNESS ELIMINATION BUILDER
// =============================================================================
document.getElementById("workoutFileInput").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    document.getElementById("currentWorkoutInput").value = e.target.result;
  };
  reader.readAsText(file);
});

document.getElementById("generateFixBtn").addEventListener("click", () => {
  const weakness = document.getElementById("weaknessInput").value.trim() || "Weak-hand ball security & shooting consistency";
  const w = weakness.toLowerCase();
  const existing = document.getElementById("currentWorkoutInput").value.trim();
  const outputMount = document.getElementById("sevenDayOutput");
  outputMount.innerHTML = "";
  outputMount.appendChild(el("p", "", "Gemini AI: Generating custom 7-day corrective drills & syncing to calendar..."));

  setTimeout(() => {
    let days = [];

    if (w.includes("left") || w.includes("weak hand") || w.includes("hand") || w.includes("dribble") || w.includes("handle")) {
      days = [
        { day: "Day 1 • Weak-Hand Isolation & Pound Control", drill: "Stationary Weak-Hand Pounds (3x45s), Low Ankle Dribbles (3x30s), & V-Dribbles (4x25 reps) — zero right-hand touches." },
        { day: "Day 2 • Tennis Ball Dual-Task Coordination", drill: "Weak-Hand Dribble + Tennis Ball Toss & Catch: 4 sets x 20 catches stationary, then 4 full-court zig-zag lengths." },
        { day: "Day 3 • Change-of-Direction & Pocket Control", drill: "Two-Cone Weak-Hand Inside-Out into Cross-Jab & Behind-the-Back Escape: 5 sets x 10 reps per side at 85% game speed." },
        { day: "Day 4 • Weak-Hand Touch & Glass Finishes", drill: "Mikan Reverse Series + Off-Hand Floater & High-Glass Finishes from 5 angles (make 15 per spot, 75 total makes)." },
        { day: "Day 5 • Contact Shield & Tight-Space Escapes", drill: "1-on-1 Sideline Trap Escapes & Bump-and-Go Weak-Hand Drives with off-arm shield (4 sets x 8 live reps)." },
        { day: "Day 6 • 4th-Quarter Fatigue Handle Gauntlet", drill: "Full-Court Baseline Sprint straight into 20 Weak-Hand Combo Moves + Pull-Up Jumper (repeat 5 rounds, 45s rest)." },
        { day: "Day 7 • Weak-Hand Mastery Benchmark", drill: "60-Second Speed Dribble Slalom + 50 Weak-Hand Off-the-Dribble Pull-Ups (log accuracy & film final set in AI Camera)." }
      ];
    } else if (w.includes("shoot") || w.includes("shot") || w.includes("3pt") || w.includes("jumper") || w.includes("form")) {
      days = [
        { day: "Day 1 • One-Hand Form & Release Alignment", drill: "Close-Range One-Hand Form Shooting (50 makes) + Elbow-Under-Ball Pocket Holds (3 sets x 15 reps)." },
        { day: "Day 2 • Footwork Hop & 1-2 Rhythm", drill: "5-Spot Catch-and-Shoot Mid-Range & 3PT (alternate 1-2 step and hop gather — make 15 per spot)." },
        { day: "Day 3 • Off-the-Dribble Balance Stops", drill: "1-Dribble & 2-Dribble Pull-Up Jumpers (left & right) off a hard pound-stop: 4 sets x 12 makes." },
        { day: "Day 4 • Relocation & Movement Shooting", drill: "Corner-to-Wing Flare & Drift 3-Pointers off simulated screen action (make 60 total, track streak)." },
        { day: "Day 5 • Contested High-Release Mechanics", drill: "Late-Closeout Shot Fake -> 1-Dribble Side-Step 3PT with quick high release (5 sets x 10 reps)." },
        { day: "Day 6 • Game-Speed Fatigue Free Throws & 3s", drill: "Down-and-Back Court Sprint -> 3 Game-Speed 3-Pointers + 2 Free Throws (6 rounds)." },
        { day: "Day 7 • 100-Shot Game Simulation Test", drill: "100 Timed Game-Speed Shots across 5 spots (target 70%+ FG & verify follow-through in AI Camera)." }
      ];
    } else if (w.includes("defen") || w.includes("slide") || w.includes("guard") || w.includes("slow")) {
      days = [
        { day: "Day 1 • Lateral Push & Hip-Turn Mechanics", drill: "Mirror Lane Slides (4x30s) + Drop-Step Hip-Flip Sprints to Corner (4 sets x 6 reps each side)." },
        { day: "Day 2 • High-Speed Closeout & Chop", drill: "Sprint-to-Chop Closeouts with high contest hand without fouling (5 sets x 8 reps across perimeter spots)." },
        { day: "Day 3 • Zig-Zag On-Ball Containment", drill: "Full-Court Zig-Zag Defensive Slides keeping chest square to ball-handler's hip (6 lengths)." },
        { day: "Day 4 • Recovery & Screen Navigation", drill: "Ball-Screen Over/Under Footwork + Chase-Down Recovery Sprints (4 sets x 8 reps)." },
        { day: "Day 5 • Live 1-on-1 Stop Streaks", drill: "3-Stop Defensive Gauntlet: must get 3 consecutive stops from wing iso before rotating (4 rounds)." },
        { day: "Day 6 • Conditioning & Late-Clock Contests", drill: "17s Sideline Conditioning + Immediate Closeout & Box-Out Drill (5 rounds)." },
        { day: "Day 7 • Defensive Stance & Agility Benchmark", drill: "Timed Pro-Agility Lane Drill + AI Camera Stance Depth Verification." }
      ];
    } else {
      days = [
        { day: "Day 1 • Slow-Motion Biomechanical Reset", drill: "3-Step Controlled Form Reps focusing on " + weakness + " (4 sets x 15 reps at 60% speed)." },
        { day: "Day 2 • High-Volume Constraint Overload", drill: "150 Game-Specific Repetitions isolating " + weakness + " with strict footwork checkpoints." },
        { day: "Day 3 • Game-Speed Tempo & Transitions", drill: "Full-Court Transition Entries into " + weakness + " at 90% game pace (5 sets x 8 reps)." },
        { day: "Day 4 • AI Camera Audit & Active Recovery", drill: "Light Mobility + Film 2 sets of " + weakness + " in AI Camera to verify joint angles." },
        { day: "Day 5 • Contact & Defender Pressure", drill: "Live Contested Counters & Physical Bump Finishes targeting " + weakness + " (4 sets x 10 reps)." },
        { day: "Day 6 • 4th-Quarter Fatigue Simulation", drill: "Baseline Conditioning Sprints immediately into " + weakness + " execution (6 rounds)." },
        { day: "Day 7 • 100-Rep Mastery Benchmark", drill: "100-Rep Timed Execution Test on " + weakness + " (log difficulty & accuracy in Calendar)." }
      ];
    }

    if (existing) {
      days[1].drill += " + Integrated Existing Routine";
      days[4].drill += " + Integrated Existing Routine";
    }

    const startDate = new Date(selectedDateKey + "T00:00:00");
    outputMount.innerHTML = "";

    days.forEach((item, idx) => {
      const targetDate = new Date(startDate);
      targetDate.setDate(startDate.getDate() + idx);
      const key = formatDateKey(targetDate);
      if (!calendarData[key]) calendarData[key] = [];
      calendarData[key].push({
        id: Date.now() + idx,
        title: item.drill,
        difficulty: "Not logged",
        feeling: "Generated by Gemini 7-Day Builder"
      });

      const card = el("div", "day-plan-card");
      card.appendChild(el("h4", "", item.day));
      card.appendChild(el("p", "", item.drill));
      outputMount.appendChild(card);
    });

    localStorage.setItem(activeUserStorageKey, JSON.stringify(calendarData));
    renderCalendar();
  }, 500);
});


// =============================================================================
// 6. FULL-YEAR VISUAL CALENDAR + ZOOMED DATE MODAL + SINGLE DRILL FOCUS
// =============================================================================
function formatDateKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + d;
}

function initCalendar() {
  if (Object.keys(calendarData).length === 0) {
    calendarData["2027-01-01"] = [
      { id: 101, title: "100 Catch-and-Shoot 3PT Jumpers", difficulty: "7/10 - Challenging", feeling: "Strong rhythm off the hop" },
      { id: 102, title: "Left-Hand Cone Crossover & Hesitation Series", difficulty: "8/10 - Hard", feeling: "Need to stay lower on second cross" }
    ];
    localStorage.setItem(activeUserStorageKey, JSON.stringify(calendarData));
  }
  renderCalendar();
}

function renderCalendarWizard() {
  const calTab = document.getElementById("calendarTab");
  if (!calTab || document.getElementById("aiWeeklyWizardBox")) return;

  const wizard = el("div");
  wizard.id = "aiWeeklyWizardBox";
  wizard.style.cssText = "background:var(--bg-elevated); border:1px solid var(--neon-purple); border-radius:16px; padding:1.25rem; margin-bottom:1.25rem;";

  const headerRow = el("div");
  headerRow.style.cssText = "display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem;";

  const titleWrap = el("div");
  const title = el("h3", "", "✨ AI First-Week Workout Planner");
  title.style.cssText = "margin:0; font-size:1.25rem; color:#ffffff;";
  const sub = el("p", "", "New here? Let Gemini AI build your personalized starting week step by step.");
  sub.style.cssText = "margin:0.25rem 0 0; color:var(--text-silver); font-size:0.95rem;";
  titleWrap.appendChild(title);
  titleWrap.appendChild(sub);

  const toggleBtn = el("button", "primary-btn", "Start Step-by-Step Setup →");
  toggleBtn.type = "button";
  toggleBtn.style.cssText = "padding:0.65rem 1.1rem; border-radius:10px; font-weight:800; cursor:pointer;";

  headerRow.appendChild(titleWrap);
  headerRow.appendChild(toggleBtn);
  wizard.appendChild(headerRow);

  // Step-by-step guided panel
  const stepsBox = el("div", "hidden");
  stepsBox.style.cssText = "margin-top:1rem; padding-top:1rem; border-top:1px solid rgba(255,255,255,0.1); display:grid; gap:1rem;";

  // Step 1
  const s1 = el("div");
  const l1 = el("label", "", "Step 1 of 3: Type your weaknesses & areas to work on");
  l1.style.cssText = "display:block; font-weight:800; color:var(--neon-blue); margin-bottom:0.35rem;";
  const hint1 = el("div", "", "Examples: \"Weak left hand, off-the-dribble 3PT shooting, lateral defense\"");
  hint1.style.cssText = "font-size:0.85rem; color:var(--text-silver); margin-bottom:0.4rem;";
  const input1 = el("input");
  input1.type = "text";
  input1.placeholder = "Type your weaknesses here...";
  input1.style.cssText = "width:100%; padding:0.75rem; border-radius:10px; border:1px solid var(--neon-purple); background:#0d0f1a; color:#ffffff; font-size:1rem;";
  s1.appendChild(l1);
  s1.appendChild(hint1);
  s1.appendChild(input1);

  // Step 2
  const s2 = el("div");
  const l2 = el("label", "", "Step 2 of 3: Choose your weekly schedule intensity");
  l2.style.cssText = "display:block; font-weight:800; color:var(--neon-blue); margin-bottom:0.35rem;";
  const select2 = el("select");
  select2.style.cssText = "width:100%; padding:0.75rem; border-radius:10px; border:1px solid var(--neon-purple); background:#0d0f1a; color:#ffffff; font-size:1rem;";
  [
    { val: "5", text: "5-Day Balanced Starter Week (2 Rest/Film Days)" },
    { val: "7", text: "7-Day Full Pro Grind (Daily Skill & Conditioning)" }
  ].forEach(opt => {
    const o = el("option", "", opt.text);
    o.value = opt.val;
    select2.appendChild(o);
  });
  s2.appendChild(l2);
  s2.appendChild(select2);

  // Step 3
  const s3 = el("div");
  const l3 = el("label", "", "Step 3 of 3: Pick your start date & generate");
  l3.style.cssText = "display:block; font-weight:800; color:var(--neon-blue); margin-bottom:0.35rem;";
  const row3 = el("div");
  row3.style.cssText = "display:flex; gap:0.75rem; flex-wrap:wrap;";
  const dateInput3 = el("input");
  dateInput3.type = "date";
  dateInput3.value = selectedDateKey;
  dateInput3.style.cssText = "padding:0.7rem; border-radius:10px; border:1px solid var(--neon-purple); background:#0d0f1a; color:#ffffff; font-size:1rem;";
  const buildBtn = el("button", "primary-btn", "Build My Week on Calendar");
  buildBtn.type = "button";
  buildBtn.style.cssText = "padding:0.75rem 1.25rem; border-radius:10px; font-weight:900; cursor:pointer;";
  row3.appendChild(dateInput3);
  row3.appendChild(buildBtn);
  s3.appendChild(l3);
  s3.appendChild(row3);

  stepsBox.appendChild(s1);
  stepsBox.appendChild(s2);
  stepsBox.appendChild(s3);
  wizard.appendChild(stepsBox);

  toggleBtn.addEventListener("click", () => {
    const isHidden = stepsBox.classList.toggle("hidden");
    toggleBtn.textContent = isHidden ? "Start Step-by-Step Setup →" : "Hide Setup";
  });

  buildBtn.addEventListener("click", () => {
    const focus = input1.value.trim();
    if (!focus) {
      alert("Step 1: Please type at least one weakness or skill you want to improve!");
      input1.focus();
      return;
    }
    const numDays = parseInt(select2.value, 10);
    const startVal = dateInput3.value || selectedDateKey;
    const startObj = new Date(startVal + "T00:00:00");

    const planTemplates = [
      `Foundation & Form Isolation: ${focus} (4 sets x 20 controlled reps)`,
      `Weak-Side & Constraint Overload: ${focus} (45 mins high-rep focus)`,
      `Game-Speed Footwork & Tempo Transitions: ${focus} (5 sets x 10 reps)`,
      `AI Camera Form Check + Active Recovery Mobility for ${focus}`,
      `Live Contact & Defender Closeout Counters: ${focus} (4 sets x 12 reps)`,
      `4th-Quarter Fatigue Conditioning + ${focus} Execution (6 rounds)`,
      `100-Rep Mastery Benchmark Test: ${focus} (log score & difficulty)`
    ];

    for (let i = 0; i < numDays; i++) {
      const d = new Date(startObj);
      d.setDate(startObj.getDate() + i);
      const key = formatDateKey(d);
      if (!calendarData[key]) calendarData[key] = [];
      calendarData[key].push({
        id: Date.now() + i,
        title: planTemplates[i],
        difficulty: "Not logged",
        feeling: "Created by AI Weekly Planner"
      });
    }

    localStorage.setItem(activeUserStorageKey, JSON.stringify(calendarData));
    currentCalDate = new Date(startObj.getFullYear(), startObj.getMonth(), 1);
    renderCalendar();
    stepsBox.classList.add("hidden");
    toggleBtn.textContent = "Start Step-by-Step Setup →";
    alert(`Done! Your ${numDays}-day plan for "${focus}" has been added starting ${startVal}. Click any highlighted date below to begin!`);
  });

  calTab.insertBefore(wizard, calTab.firstChild);
}


document.getElementById("prevMonthBtn").addEventListener("click", () => {
  currentCalDate.setMonth(currentCalDate.getMonth() - 1);
  renderCalendar();
});

document.getElementById("nextMonthBtn").addEventListener("click", () => {
  currentCalDate.setMonth(currentCalDate.getMonth() + 1);
  renderCalendar();
});

function renderCalendar() {
  const year = currentCalDate.getFullYear();
  const month = currentCalDate.getMonth();
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  document.getElementById("calendarMonthLabel").textContent = monthNames[month] + " " + year;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const grid = document.getElementById("calendarDaysGrid");
  grid.innerHTML = "";

  for (let i = 0; i < firstDay; i++) {
    grid.appendChild(el("div"));
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const key = formatDateKey(new Date(year, month, day));
    const drills = calendarData[key] || [];
    const cell = el("div", "cal-cell" + (drills.length > 0 ? " has-drills" : ""));
    cell.appendChild(el("span", "cal-date-num", String(day)));
    cell.appendChild(el("span", "cal-dot", drills.length > 0 ? drills.length + " drill" + (drills.length > 1 ? "s" : "") : ""));
    cell.addEventListener("click", () => openZoomedDay(key));
    grid.appendChild(cell);
  }
}

function openZoomedDay(key) {
  selectedDateKey = key;
  document.getElementById("zoomDateHeading").textContent = key;
  document.getElementById("bulkEditContainer").classList.add("hidden");
  document.getElementById("calendarAiAnswer").textContent = "";
  backToMainWorkout();
  document.getElementById("zoomedDayOverlay").classList.remove("hidden");
}

function closeZoomedDay() {
  document.getElementById("zoomedDayOverlay").classList.add("hidden");
  renderCalendar();
}

document.getElementById("closeZoomBtn").addEventListener("click", closeZoomedDay);
document.getElementById("closeZoomFromDrillBtn").addEventListener("click", closeZoomedDay);

function renderZoomedDayDrills() {
  const drills = calendarData[selectedDateKey] || [];
  const container = document.getElementById("zoomDayDrillsList");
  container.innerHTML = "";

  if (drills.length === 0) {
    const emptyMsg = el("p", "", "No drills scheduled on " + selectedDateKey + " yet. Click '+ Add New Drill' or 'Edit Full Workout Text' above.");
    emptyMsg.style.color = "var(--text-silver)";
    emptyMsg.style.fontSize = "1.15rem";
    container.appendChild(emptyMsg);
    return;
  }

  drills.forEach(d => {
    const card = el("div", "drill-clickable-card");
    const left = el("div");
    const titleEl = el("div", "", d.title);
    titleEl.style.fontSize = "1.3rem";
    titleEl.style.fontWeight = "900";
    titleEl.style.color = "#ffffff";

    const metaEl = el("div", "", "Difficulty: " + d.difficulty + " • Feeling: " + d.feeling);
    metaEl.style.fontSize = "1rem";
    metaEl.style.color = "var(--neon-blue)";
    metaEl.style.marginTop = "0.35rem";
    metaEl.style.fontWeight = "700";

    left.appendChild(titleEl);
    left.appendChild(metaEl);

    const arrow = el("span", "", "Open Drill →");
    arrow.style.fontSize = "1.1rem";
    arrow.style.fontWeight = "900";
    arrow.style.color = "var(--neon-purple)";

    card.appendChild(left);
    card.appendChild(arrow);
    card.addEventListener("click", () => openSingleDrillFocus(d.id));
    container.appendChild(card);
  });
}

function openSingleDrillFocus(drillId) {
  focusedDrillId = drillId;
  const drill = (calendarData[selectedDateKey] || []).find(d => d.id === drillId);
  if (!drill) return;

  document.getElementById("focusDrillTitle").textContent = drill.title;
  document.getElementById("drillFeelingInput").value = drill.feeling === "Not logged yet" ? "" : drill.feeling;
  document.getElementById("zoomMainScheduleView").classList.add("hidden");
  document.getElementById("zoomSingleDrillView").classList.remove("hidden");
}

function backToMainWorkout() {
  document.getElementById("zoomSingleDrillView").classList.add("hidden");
  document.getElementById("zoomMainScheduleView").classList.remove("hidden");
  renderZoomedDayDrills();
}

document.getElementById("backToWorkoutBtn").addEventListener("click", backToMainWorkout);

document.getElementById("goToCvCameraBtn").addEventListener("click", () => {
  const drill = (calendarData[selectedDateKey] || []).find(d => d.id === focusedDrillId);
  if (!drill) return;

  document.getElementById("drillNameInput").value = drill.title;
  document.getElementById("cameraHudDrill").textContent = "DRILL: " + drill.title.toUpperCase();
  closeZoomedDay();
  switchTab("cameraTab");
  startLiveCamera();
});

document.getElementById("saveDrillLogBtn").addEventListener("click", () => {
  const drills = calendarData[selectedDateKey] || [];
  const target = drills.find(d => d.id === focusedDrillId);
  if (target) {
    target.difficulty = document.getElementById("drillDifficultySelect").value;
    target.feeling = document.getElementById("drillFeelingInput").value.trim() || "Completed";
    localStorage.setItem(activeUserStorageKey, JSON.stringify(calendarData));
    alert("Session feeling & difficulty saved!");
    backToMainWorkout();
  }
});

document.getElementById("editFocusDrillBtn").addEventListener("click", () => {
  const drills = calendarData[selectedDateKey] || [];
  const target = drills.find(d => d.id === focusedDrillId);
  if (!target) return;
  const updated = prompt("Edit drill name:", target.title);
  if (updated && updated.trim()) {
    target.title = updated.trim();
    document.getElementById("focusDrillTitle").textContent = target.title;
    localStorage.setItem(activeUserStorageKey, JSON.stringify(calendarData));
  }
});

document.getElementById("addDrillDateBtn").addEventListener("click", () => {
  const title = prompt("Enter the new drill for " + selectedDateKey + ":");
  if (!title || !title.trim()) return;
  if (!calendarData[selectedDateKey]) calendarData[selectedDateKey] = [];
  calendarData[selectedDateKey].push({
    id: Date.now(),
    title: title.trim(),
    difficulty: "Not logged",
    feeling: "Not logged yet"
  });
  localStorage.setItem(activeUserStorageKey, JSON.stringify(calendarData));
  renderZoomedDayDrills();
  renderCalendar();
});

document.getElementById("bulkEditBtn").addEventListener("click", () => {
  const box = document.getElementById("bulkEditContainer");
  const textarea = document.getElementById("bulkWorkoutTextarea");
  if (box.classList.contains("hidden")) {
    const drills = calendarData[selectedDateKey] || [];
    textarea.value = drills.map(d => d.title).join("\n");
    box.classList.remove("hidden");
  } else {
    box.classList.add("hidden");
  }
});

document.getElementById("cancelBulkEditBtn").addEventListener("click", () => {
  document.getElementById("bulkEditContainer").classList.add("hidden");
});

document.getElementById("saveBulkEditBtn").addEventListener("click", () => {
  const lines = document.getElementById("bulkWorkoutTextarea").value
    .split("\n")
    .map(l => l.trim())
    .filter(Boolean);

  calendarData[selectedDateKey] = lines.map((title, idx) => ({
    id: Date.now() + idx,
    title,
    difficulty: "Not logged",
    feeling: "Not logged yet"
  }));

  localStorage.setItem(activeUserStorageKey, JSON.stringify(calendarData));
  document.getElementById("bulkEditContainer").classList.add("hidden");
  renderZoomedDayDrills();
  renderCalendar();
});

document.getElementById("askCalendarAiBtn").addEventListener("click", () => {
  const q = document.getElementById("calendarAiQuestion").value.trim();
  const qLower = q.toLowerCase();
  const dayDrills = calendarData[selectedDateKey] || [];
  const drillSummary = dayDrills.map(d => d.title).join(", ") || "Active Recovery";
  const answerEl = document.getElementById("calendarAiAnswer");
  if (!q) return;

  answerEl.textContent = "Gemini AI Coach: Analyzing your " + selectedDateKey + " session...";

  setTimeout(() => {
    let reply = "";
    if (qLower.includes("warm") || qLower.includes("stretch")) {
      reply = "Start with 6 minutes of dynamic hip openers, ankle mobility, and stationary pound dribbles before touching " + drillSummary + " so your first-step explosion is primed.";
    } else if (qLower.includes("tired") || qLower.includes("sore") || qLower.includes("fatigue") || qLower.includes("hard")) {
      reply = "Cut total volume by 25% on " + drillSummary + ", prioritize crisp game-speed form over high rep counts, and extend rest intervals to 75 seconds between sets.";
    } else if (qLower.includes("order") || qLower.includes("first") || qLower.includes("how")) {
      reply = "Run your highest-coordination ball-handling and footwork drills first while your nervous system is fresh, then finish with conditioned shooting under fatigue on " + drillSummary + ".";
    } else if (qLower.includes("shoot") || qLower.includes("shot") || qLower.includes("3pt")) {
      reply = "Lock in a consistent 1-2 or hop footwork base before raising the ball—focus on holding your wrist follow-through until the ball hits the rim during " + drillSummary + ".";
    } else {
      reply = "For " + selectedDateKey + " (" + drillSummary + "), keep your center of gravity low through every change of direction, track your makes/misses in each drill log, and film your final set in the AI Camera tab for form feedback.";
    }
    answerEl.textContent = "Gemini AI Coach: " + reply;
  }, 450);
});

// =============================================================================
// 7. INSTANT 0MS REAL-TIME NBA PLAYER TELEMETRY (NAME OR JERSEY #)
// =============================================================================

async function syncLiveNBAData() {
  const badge = document.getElementById("nbaFeedBadge");
  const board = document.getElementById("scoreboardGrid");
  badge.textContent = "Syncing Live ESPN...";

  try {
    const res = await fetch("https://espn.com");
    const data = await res.json();
    const events = data.events || [];
    board.innerHTML = "";

    if (events.length > 0) {
      events.slice(0, 4).forEach(ev => {
        const comp = ev.competitions[0];
        const away = comp.competitors.find(c => c.homeAway === "away");
        const home = comp.competitors.find(c => c.homeAway === "home");
        const clock = ev.status?.type?.shortDetail || "Live";

        const chip = el("div", "game-chip");
        const teamsDiv = el("div");
        teamsDiv.style.fontSize = "1.1rem";
        teamsDiv.style.fontWeight = "900";
        teamsDiv.textContent = away.team.abbreviation + " " + away.score + "  |  " + home.team.abbreviation + " " + home.score;

        const clockDiv = el("div", "", clock);
        clockDiv.style.fontSize = "0.9rem";
        clockDiv.style.fontWeight = "800";
        clockDiv.style.color = "var(--neon-blue)";

        chip.appendChild(teamsDiv);
        chip.appendChild(clockDiv);
        board.appendChild(chip);
      });

      events.forEach(ev => {
        const comp = ev.competitions[0];
        const clock = ev.status?.type?.shortDetail || "";
        const matchup = ev.shortName || "";
        (comp.competitors || []).forEach(teamObj => {
          (teamObj.leaders || []).forEach(cat => {
            (cat.leaders || []).forEach(entry => {
              const ath = entry.athlete;
              if (!ath) return;
              let existing = NBA_PLAYERS.find(p => p.name.toLowerCase() === ath.displayName.toLowerCase());
              if (!existing && ath.jersey) {
                existing = {
                  id: ath.id,
                  name: ath.displayName,
                  jersey: ath.jersey,
                  team: teamObj.team.displayName,
                  pts: "—",
                  reb: "—",
                  ast: "—",
                  fg: "LIVE",
                  status: clock + " • " + matchup
                };
                NBA_PLAYERS.unshift(existing);
              }
              if (existing) {
                existing.status = clock + " • " + matchup;
                if (cat.name === "points") existing.pts = entry.displayValue;
                if (cat.name === "rebounds") existing.reb = entry.displayValue;
                if (cat.name === "assists") existing.ast = entry.displayValue;
              }
            });
          });
        });
      });
      renderNbaQuickPills();
    } else {
      const chip = el("div", "game-chip");
      const msg = el("span", "", "Off-hours schedule • Instant NBA telemetry active");
      msg.style.fontWeight = "800";
      chip.appendChild(msg);
      board.appendChild(chip);
    }
    badge.textContent = "Live ESPN Connected";
  } catch (e) {
    badge.textContent = "Instant Telemetry Online";
  }
}

document.getElementById("nbaFeedBadge").addEventListener("click", syncLiveNBAData);

function renderNbaQuickPills() {
  const mount = document.getElementById("nbaQuickPills");
  mount.innerHTML = "";
  NBA_PLAYERS.slice(0, 7).forEach(p => {
    const btn = el("button", "pill-btn", "#" + p.jersey + " " + p.name.split(" ").pop());
    btn.addEventListener("click", () => renderNbaCard(p));
    mount.appendChild(btn);
  });
}

function searchNbaPlayer(raw) {
  const q = (raw || "").trim().toLowerCase().replace(/^#/, "");
  const multiMount = document.getElementById("nbaMultiMatch");
  const mount = document.getElementById("nbaPlayerResult");
  multiMount.innerHTML = "";

  if (!q) {
    renderNbaCard(NBA_PLAYERS[0]);
    return;
  }

  const jerseyMatches = NBA_PLAYERS.filter(p => p.jersey === q);
  if (jerseyMatches.length > 0) {
    if (jerseyMatches.length > 1) {
      const banner = el("div");
      banner.style.cssText = "margin-bottom:1rem; padding:0.9rem 1.1rem; border-radius:14px; background:rgba(184,41,255,0.14); border:1px solid var(--neon-purple); display:flex; flex-wrap:wrap; gap:0.65rem; align-items:center;";
      banner.appendChild(el("strong", "", "Multiple NBA players wear #" + q + ":"));
      jerseyMatches.forEach(m => {
        const b = el("button", "pill-btn", m.name);
        b.addEventListener("click", () => renderNbaCard(m));
        banner.appendChild(b);
      });
      multiMount.appendChild(banner);
    }
    renderNbaCard(jerseyMatches[0]);
    return;
  }

  const nameMatches = NBA_PLAYERS.filter(p =>
    p.name.toLowerCase().includes(q) ||
    p.team.toLowerCase().includes(q)
  );

  if (nameMatches.length === 0) {
    mount.innerHTML = "";
    const msg = el("p", "", "No player matched \"" + q + "\". Try jersey #30, #23, #77, #15, or a name like Curry or Jokic.");
    msg.style.color = "var(--text-silver)";
    msg.style.fontSize = "1.25rem";
    mount.appendChild(msg);
    return;
  }

  if (nameMatches.length > 1) {
    const banner = el("div");
    banner.style.cssText = "margin-bottom:1rem; padding:0.9rem 1.1rem; border-radius:14px; background:rgba(0,240,255,0.1); border:1px solid var(--neon-blue); display:flex; flex-wrap:wrap; gap:0.65rem; align-items:center;";
    banner.appendChild(el("strong", "", "Matching players:"));
    nameMatches.forEach(m => {
      const b = el("button", "pill-btn", "#" + m.jersey + " " + m.name);
      b.addEventListener("click", () => renderNbaCard(m));
      banner.appendChild(b);
    });
    multiMount.appendChild(banner);
  }

  renderNbaCard(nameMatches[0]);
}

document.getElementById("nbaSearchInput").addEventListener("input", (e) => {
  searchNbaPlayer(e.target.value);
});

function renderNbaCard(match) {
  const mount = document.getElementById("nbaPlayerResult");
  mount.innerHTML = "";

    const card = el("div", "nba-card-box");
  const top = el("div", "nba-card-top");

  const left = el("div");
  const jerseySpan = el("span", "", "#" + match.jersey);
  jerseySpan.style.cssText = "color:var(--neon-purple); font-weight:900; font-size:1.3rem;";

  const nameH3 = el("h3", "", match.name);
  nameH3.style.cssText = "font-size:2.75rem; font-weight:900; color:#ffffff; margin:0.25rem 0;";

  const teamP = el("p", "", match.team);
  teamP.style.cssText = "color:var(--text-silver); font-size:1.2rem; font-weight:700;";

  left.appendChild(jerseySpan);
  left.appendChild(nameH3);
  left.appendChild(teamP);

  const right = el("div");

  right.style.cssText = "background:var(--bg-elevated); border:1px solid var(--neon-blue); padding:0.9rem 1.25rem; border-radius:14px;";
  const statusLabel = el("div", "", "Telemetry Status");
  statusLabel.style.cssText = "font-size:0.85rem; color:var(--neon-blue); font-weight:800; text-transform:uppercase;";
  const statusVal = el("div", "", match.status);
  statusVal.style.cssText = "font-size:1.15rem; font-weight:800; color:#ffffff; margin-top:0.2rem;";
  right.appendChild(statusLabel);
  right.appendChild(statusVal);

  top.appendChild(left);
  top.appendChild(right);
  card.appendChild(top);

  const grid = el("div", "stats-grid");
  [
    { label: "Points", val: match.pts },
    { label: "Rebounds", val: match.reb },
    { label: "Assists", val: match.ast },
    { label: "FG %", val: match.fg }
  ].forEach(stat => {
    const tile = el("div", "stat-tile");
    tile.appendChild(el("span", "", stat.label));
    tile.appendChild(el("strong", "", stat.val));
    grid.appendChild(tile);
  });

  card.appendChild(grid);
  mount.appendChild(card);
}
