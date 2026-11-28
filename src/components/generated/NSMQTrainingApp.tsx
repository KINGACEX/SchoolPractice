import React, { useEffect, useMemo, useState } from "react";
import { validateImportedQuestionBank } from "../../lib/question-bank";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
type Subject = "Biology" | "Chemistry" | "Physics" | "Mathematics";
type Round = "Fundamentals" | "Speed Race" | "Problem of the Day" | "True / False" | "Riddles";
type ReviewCard = { dueAt: number; intervalDays: number; ease: number; repetitions: number; lapses: number; lastGrade: string; errorType?: string };
type Q = {
  id: string;
  subject: Subject;
  topic: string;
  round: Round;
  level: string;
  prompt: string;
  answer: string;
  explanation: string;
  options?: string[];
  clues?: string[];
  hint?: string;
  source: string;
};
const subjects: Subject[] = ["Biology", "Chemistry", "Physics", "Mathematics"];
const rounds: Round[] = ["Fundamentals", "Speed Race", "Problem of the Day", "True / False", "Riddles"];
const seed: Q[] = [{
  id: "b1",
  subject: "Biology",
  topic: "Cell biology",
  round: "Fundamentals",
  level: "Foundation",
  prompt: "Which organelle is the principal site of aerobic respiration in a typical eukaryotic cell?",
  options: ["Ribosome", "Mitochondrion", "Golgi apparatus", "Lysosome"],
  answer: "Mitochondrion",
  explanation: "Mitochondria contain the enzymes and electron-transport machinery used in aerobic respiration and ATP production.",
  source: "Original demo question; verify with an SHS Biology text."
}, {
  id: "b2",
  subject: "Biology",
  topic: "Genetics",
  round: "Speed Race",
  level: "Intermediate",
  prompt: "In a monohybrid cross Aa × Aa, what fraction of offspring is expected to be homozygous recessive?",
  answer: "1/4",
  explanation: "The possible genotypes are AA, Aa, Aa and aa. One out of four is homozygous recessive.",
  source: "Original demo question; standard Mendelian genetics."
}, {
  id: "b3",
  subject: "Biology",
  topic: "Ecology",
  round: "True / False",
  level: "Intermediate",
  prompt: "Energy is recycled continuously between trophic levels in an ecosystem.",
  answer: "False",
  explanation: "Energy flows through ecosystems and is dissipated as heat; matter and nutrients are recycled.",
  source: "Original demo question; standard ecology."
}, {
  id: "b4",
  subject: "Biology",
  topic: "Human physiology",
  round: "Riddles",
  level: "Advanced",
  prompt: "Identify the structure.",
  clues: ["I am a hollow muscular organ found in the thoracic cavity.", "I contain four chambers separated by septa.", "Valves in me help keep blood flowing in one direction.", "I pump blood into both pulmonary and systemic circuits.", "My rhythmic contractions are initiated by the sinoatrial node."],
  answer: "The heart",
  explanation: "The heart is a four-chambered muscular organ that pumps blood through pulmonary and systemic circuits.",
  source: "Original demo riddle; standard physiology."
}, {
  id: "c1",
  subject: "Chemistry",
  topic: "Acids and bases",
  round: "Fundamentals",
  level: "Foundation",
  prompt: "What is the pH of a neutral aqueous solution at 25 °C?",
  options: ["0", "5", "7", "14"],
  answer: "7",
  explanation: "At 25 °C, a neutral solution has equal hydrogen and hydroxide ion concentrations, giving pH 7.",
  source: "Original demo question; standard acid-base chemistry."
}, {
  id: "c2",
  subject: "Chemistry",
  topic: "Mole concept",
  round: "Speed Race",
  level: "Intermediate",
  prompt: "How many moles are present in 9.0 g of water? (H=1, O=16)",
  answer: "0.50 mol",
  explanation: "Molar mass of H₂O = 18 g mol⁻¹. Amount = 9.0 ÷ 18 = 0.50 mol.",
  source: "Original demo question; standard stoichiometry."
}, {
  id: "c3",
  subject: "Chemistry",
  topic: "Electrolysis",
  round: "True / False",
  level: "Intermediate",
  prompt: "During electrolysis, oxidation occurs at the anode.",
  answer: "True",
  explanation: "Oxidation is loss of electrons and occurs at the anode.",
  source: "Original demo question; standard electrochemistry."
}, {
  id: "c4",
  subject: "Chemistry",
  topic: "Periodic table",
  round: "Riddles",
  level: "Advanced",
  prompt: "Identify the element.",
  clues: ["I belong to Group 17 of the periodic table.", "I am located in Period 3.", "My elemental molecules are diatomic.", "I form a pale greenish-yellow gas at room temperature.", "My aqueous solution is used in disinfection and bleaching."],
  answer: "Chlorine",
  explanation: "Chlorine (Cl₂) is a Period 3 halogen and dissolves in water to form chlorine water.",
  source: "Original demo riddle; standard inorganic chemistry."
}, {
  id: "p1",
  subject: "Physics",
  topic: "Electricity",
  round: "Fundamentals",
  level: "Foundation",
  prompt: "A 12 V potential difference is applied across a 4 Ω resistor. What current flows?",
  options: ["0.3 A", "3 A", "8 A", "48 A"],
  answer: "3 A",
  explanation: "By Ohm’s law, I = V/R = 12/4 = 3 A.",
  source: "Original demo question; standard electricity."
}, {
  id: "p2",
  subject: "Physics",
  topic: "Motion",
  round: "Speed Race",
  level: "Intermediate",
  prompt: "A body starts from rest and accelerates uniformly at 2 m s⁻² for 5 s. Find its final velocity.",
  answer: "10 m/s",
  explanation: "Using v = u + at: v = 0 + (2 × 5) = 10 m s⁻¹.",
  source: "Original demo question; standard kinematics."
}, {
  id: "p3",
  subject: "Physics",
  topic: "Waves",
  round: "True / False",
  level: "Intermediate",
  prompt: "The frequency of a wave changes when it enters a different medium, even if the source remains unchanged.",
  answer: "False",
  explanation: "The source fixes frequency. Speed and wavelength may change between media, but frequency remains constant.",
  source: "Original demo question; standard wave physics."
}, {
  id: "p4",
  subject: "Physics",
  topic: "Electromagnetism",
  round: "Riddles",
  level: "Advanced",
  prompt: "Identify the law.",
  clues: ["I am used to describe electromagnetic induction.", "I relate induced e.m.f. to the rate of change of magnetic flux linkage.", "The direction of the induced effect opposes the change that produces it.", "My equation includes a negative sign.", "A changing magnetic flux through a coil is central to my application."],
  answer: "Faraday’s law with Lenz’s law",
  explanation: "Faraday’s law gives induced e.m.f.; Lenz’s law gives its opposing direction, represented by the negative sign.",
  source: "Original demo riddle; standard electromagnetism."
}, {
  id: "m1",
  subject: "Mathematics",
  topic: "Algebra",
  round: "Fundamentals",
  level: "Foundation",
  prompt: "Solve: 3x − 7 = 11.",
  options: ["4", "6", "8", "18"],
  answer: "6",
  explanation: "3x = 18, therefore x = 6.",
  source: "Original demo question; standard algebra."
}, {
  id: "m2",
  subject: "Mathematics",
  topic: "Trigonometry",
  round: "Speed Race",
  level: "Intermediate",
  prompt: "Evaluate sin 30° + cos 60°.",
  answer: "1",
  explanation: "sin 30° = 1/2 and cos 60° = 1/2. Their sum is 1.",
  source: "Original demo question; standard trigonometry."
}, {
  id: "m3",
  subject: "Mathematics",
  topic: "Statistics",
  round: "True / False",
  level: "Intermediate",
  prompt: "The mean of a data set must always be one of the values in that data set.",
  answer: "False",
  explanation: "The mean can be a value absent from the data; for example, the mean of 1 and 2 is 1.5.",
  source: "Original demo question; standard statistics."
}, {
  id: "m4",
  subject: "Mathematics",
  topic: "Number theory",
  round: "Riddles",
  level: "Advanced",
  prompt: "Determine whether a positive integer less than 30 can be divisible by both 3 and 5 and also be a perfect square.",
  clues: ["The integer must be divisible by both 3 and 5.", "Therefore, it must be a multiple of 15.", "The first positive multiple of 15 is 15, which is not a perfect square.", "A perfect square divisible by 15 must contain both prime factors with even exponents.", "The smallest such square is 3² × 5² = 225, which exceeds 30."],
  answer: "No",
  explanation: "A number divisible by 3 and 5 is divisible by 15. The smallest positive perfect square divisible by 15 is 225, which is not less than 30.",
  source: "Original demo reasoning riddle; designed to test consistency."
}, {
  id: "m5",
  subject: "Mathematics",
  topic: "Geometry",
  round: "Problem of the Day",
  level: "Advanced",
  prompt: "A rectangle has perimeter 34 cm. Its length is 3 cm more than its width. Find its area.",
  answer: "70 cm²",
  explanation: "Let width = w and length = w + 3. Then 2(2w + 3) = 34, so w = 7 cm and length = 10 cm. Area = 70 cm².",
  source: "Original demo problem; standard mensuration."
}];
const uid = () => Math.random().toString(36).slice(2, 9);
const load = <T,>(k: string, d: T): T => {
  try {
    const x = localStorage.getItem(k);
    return x ? JSON.parse(x) : d;
  } catch {
    return d;
  }
};
const norm = (s: string) => s.toLowerCase().trim().replace(/[.,!?]/g, "").replace(/\s+/g, " ");
const same = (a: string, b: string) => norm(a) === norm(b);
export const NSMQTrainingApp = () => {
  const [bank, setBank] = useState<Q[]>(() => load("qf_bank", seed));
  const [team, setTeam] = useState(() => load("qf_team", "THE SCHOLARS"));
  const [members, setMembers] = useState(() => load("qf_members", [{
    id: "1",
    name: "Team Captain",
    role: "Captain"
  }, {
    id: "2",
    name: "Contestant 2",
    role: "Contestant"
  }, {
    id: "3",
    name: "Reserve",
    role: "Reserve"
  }]));
  const [profiles, setProfiles] = useState<any[]>(() => {
    const saved = load<any[]>("qf_profiles", []);
    if (saved.length) return saved;
    return [{ id: "default", name: "Student 1", history: load<any[]>("qf_history", []) }];
  });
  const [activeProfileId, setActiveProfileId] = useState(() => load<string>("qf_active_profile", "default"));
  const activeProfile = profiles.find(p => p.id === activeProfileId) || profiles[0];
  const [history, setHistory] = useState<any[]>(() => activeProfile?.history || []);
  const [newProfileName, setNewProfileName] = useState("");
  const [page, setPage] = useState("Home"),
    [round, setRound] = useState<Round>("Fundamentals"),
    [subject, setSubject] = useState("All subjects"),
    [level, setLevel] = useState("All levels"),
    [qty, setQty] = useState(8),
    [limit, setLimit] = useState(10),
    [style, setStyle] = useState("Team rotation");
  const [speechVoices, setSpeechVoices] = useState<Array<{name:string;lang:string;localService:boolean;engineIndex:number}>>([]), [speechVoice, setSpeechVoice] = useState(-1), [speechRate, setSpeechRate] = useState(1), [speechReady, setSpeechReady] = useState(false);
  const [session, setSession] = useState<Q[]>([]),
    [pos, setPos] = useState(0),
    [answer, setAnswer] = useState(""),
    [done, setDone] = useState(false),
    [revealed, setRevealed] = useState(false),
    [hint, setHint] = useState(false),
    [score, setScore] = useState(0),
    [left, setLeft] = useState(20),
    [started, setStarted] = useState(0),
    [turn, setTurn] = useState(0),
    [clueCount, setClueCount] = useState(1),
    [riddleTimerActive, setRiddleTimerActive] = useState(false);
  const [mentalMode, setMentalMode] = useState("Quick Fire"), [mentalIndex, setMentalIndex] = useState(0), [mentalOrder, setMentalOrder] = useState<number[]>([]), [mentalAnswer, setMentalAnswer] = useState(""), [mentalScore, setMentalScore] = useState(0), [mentalActive, setMentalActive] = useState(false), [mentalLeft, setMentalLeft] = useState(10), [mentalFeedback, setMentalFeedback] = useState(""), [mentalTurn, setMentalTurn] = useState(0), [mentalStartedAt, setMentalStartedAt] = useState(0);
  const [reviewCards, setReviewCards] = useState<Record<string, ReviewCard>>(() => load("qf_review_" + activeProfileId, {}));
  useEffect(() => {
    let live = true;
    TextToSpeech.getSupportedVoices().then(({ voices }) => {
      if (!live) return;
      const english = voices.map((v, engineIndex) => ({ ...v, engineIndex })).filter(v => v.lang?.toLowerCase().startsWith("en"));
      setSpeechVoices(english);
      const preferred = english.find(v => /en-gb/i.test(v.lang)) || english.find(v => /en-us/i.test(v.lang)) || english[0];
      setSpeechVoice(preferred ? preferred.engineIndex : -1);
      setSpeechReady(english.length > 0);
    }).catch(() => { if (live) setSpeechReady(false); });
    return () => { live = false; TextToSpeech.stop().catch(() => {}); };
  }, []);
  const speakText = async (text: string, fast = false) => {
    try {
      await TextToSpeech.stop();
      await TextToSpeech.speak({ text, lang: speechVoices.find(v => v.engineIndex === speechVoice)?.lang || "en-US", rate: fast ? Math.min(1.12, speechRate + 0.08) : speechRate, pitch: 1, volume: 1, ...(speechVoice >= 0 ? { voice: speechVoice } : {}) });
    } catch {
      setToast("Voice playback is unavailable. Check that an English text-to-speech voice is installed on this device.");
    }
  };
  const mentalQuestionBank = [{topic:"Arithmetic",prompt:"48 ÷ 6 × 3",answer:"24",explanation:"Work left to right: 48 ÷ 6 = 8, then 8 × 3 = 24."},{topic:"Fractions",prompt:"Find 3/4 of 64.",answer:"48",explanation:"64 ÷ 4 = 16; 16 × 3 = 48."},{topic:"Percentages",prompt:"Find 15% of 200.",answer:"30",explanation:"10% is 20 and 5% is 10; total = 30."},{topic:"Ratio",prompt:"Share 72 in the ratio 5:3. What is the larger share?",answer:"45",explanation:"Total parts = 8; one part = 9; larger share = 5 × 9 = 45."},{topic:"Algebra",prompt:"If 3x + 5 = 26, find x.",answer:"7",explanation:"3x = 21, so x = 7."},{topic:"Indices",prompt:"Evaluate 2⁵ × 2².",answer:"128",explanation:"Add powers with the same base: 2⁷ = 128."},{topic:"Physics",prompt:"A car travels 150 m in 10 s. Find its average speed in m/s.",answer:"15",explanation:"Speed = distance ÷ time = 150 ÷ 10 = 15 m/s."},{topic:"Arithmetic",prompt:"Evaluate 17² − 16².",answer:"33",explanation:"Difference of squares: (17−16)(17+16) = 33."},{topic:"Fractions",prompt:"Express 0.375 as a fraction in simplest form.",answer:"3/8",explanation:"0.375 = 375/1000 = 3/8."},{topic:"Chemistry",prompt:"How many moles are in 36 g of water? (Mᵣ = 18)",answer:"2",explanation:"Amount = mass ÷ molar mass = 36 ÷ 18 = 2 mol."},{topic:"Percentages",prompt:"A value rises from 80 to 100. Find the percentage increase.",answer:"25",explanation:"Increase = 20; (20/80) × 100 = 25%."},{topic:"Algebra",prompt:"Solve 2(x − 3) = 18.",answer:"12",explanation:"x − 3 = 9, therefore x = 12."},{topic:"Arithmetic",prompt:"Evaluate 36 × 25.",answer:"900",explanation:"36 × 25 = 36 × 100 ÷ 4 = 900."},{topic:"Fractions",prompt:"Evaluate 5/6 − 1/3.",answer:"1/2",explanation:"1/3 = 2/6, so 5/6 − 2/6 = 3/6 = 1/2."},{topic:"Percentages",prompt:"Find 12.5% of 320.",answer:"40",explanation:"12.5% = 1/8; 320 ÷ 8 = 40."},{topic:"Ratio",prompt:"Divide 250 in the ratio 2:3. Find the smaller share.",answer:"100",explanation:"Total parts = 5; one part = 250 ÷ 5 = 50; smaller share = 2 × 50 = 100."},{topic:"Algebra",prompt:"Solve 5x − 3 = 22.",answer:"5",explanation:"Add 3 to both sides: 5x = 25, so x = 5."},{topic:"Indices",prompt:"Evaluate 3² × 3³.",answer:"243",explanation:"Add indices with the same base: 3⁵ = 243."},{topic:"Physics",prompt:"Convert 72 km/h to m/s.",answer:"20",explanation:"72 × 1000 ÷ 3600 = 20 m/s."},{topic:"Chemistry",prompt:"Find the amount in moles in 5.85 g of NaCl. (Mᵣ = 58.5)",answer:"0.1",explanation:"Amount = mass ÷ molar mass = 5.85 ÷ 58.5 = 0.10 mol."},{topic:"Physics",prompt:"A sample has mass 120 g and volume 30 cm³. Find its density.",answer:"4",explanation:"Density = mass ÷ volume = 120 ÷ 30 = 4 g/cm³."},{topic:"Physics",prompt:"A 12 V device draws 2 A. Find its electrical power.",answer:"24",explanation:"P = VI = 12 × 2 = 24 W."},{topic:"Standard form",prompt:"Write 0.00056 in standard form.",answer:"5.6 × 10^-4",explanation:"Move the decimal four places right to obtain 5.6, so the power is −4."},{topic:"Powers",prompt:"Evaluate 35².",answer:"1225",explanation:"35² = (30 + 5)² = 900 + 300 + 25 = 1225."},{topic:"Powers",prompt:"Evaluate 4³.",answer:"64",explanation:"4³ = 4 × 4 × 4 = 64."},{topic:"Percentages",prompt:"A price falls from 150 to 120. Find the percentage decrease.",answer:"20",explanation:"Decrease = 30; percentage decrease = (30 ÷ 150) × 100 = 20%."},{topic:"Fractions",prompt:"Express 7/20 as a decimal.",answer:"0.35",explanation:"7/20 = 35/100 = 0.35."},{topic:"Measurement",prompt:"Convert 2.5 km to metres.",answer:"2500",explanation:"1 km = 1000 m; 2.5 × 1000 = 2500 m."},{topic:"Algebra",prompt:"Evaluate 51² − 49².",answer:"200",explanation:"Use difference of squares: (51 − 49)(51 + 49) = 2 × 100 = 200."},{topic:"Physics",prompt:"A runner covers 240 m in 12 s. Find the average speed.",answer:"20",explanation:"Speed = distance ÷ time = 240 ÷ 12 = 20 m/s."},{topic:"Chemistry",prompt:"0.25 mol of solute is dissolved to make 500 cm³ of solution. Find the concentration in mol/dm³.",answer:"0.5",explanation:"500 cm³ = 0.5 dm³; concentration = 0.25 ÷ 0.5 = 0.5 mol/dm³."},{topic:"Percentages",prompt:"Find 35% of 80.",answer:"28",explanation:"35% of 80 = 0.35 × 80 = 28."}];
  const mentalQuestions = mentalOrder.length ? mentalOrder.map(i => mentalQuestionBank[i]) : mentalQuestionBank;
  const reshuffleMental = () => { const order = mentalQuestionBank.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } setMentalOrder(order); setMentalIndex(0); };
  const [newMember, setNewMember] = useState(""),
    [toast, setToast] = useState(""),
    [draft, setDraft] = useState({
      subject: "Biology" as Subject,
      topic: "",
      round: "Fundamentals" as Round,
      level: "Intermediate",
      prompt: "",
      answer: "",
      explanation: ""
    });
  useEffect(() => {
    localStorage.setItem("qf_bank", JSON.stringify(bank));
  }, [bank]);
  useEffect(() => {
    localStorage.setItem("qf_team", JSON.stringify(team));
  }, [team]);
  useEffect(() => {
    localStorage.setItem("qf_members", JSON.stringify(members));
  }, [members]);
  useEffect(() => {
    setProfiles(current => current.map(p => p.id === activeProfileId ? { ...p, history } : p));
    localStorage.setItem("qf_history", JSON.stringify(history));
  }, [history, activeProfileId]);
  useEffect(() => {
    localStorage.setItem("qf_review_" + activeProfileId, JSON.stringify(reviewCards));
  }, [reviewCards, activeProfileId]);
  useEffect(() => {
    localStorage.setItem("qf_profiles", JSON.stringify(profiles));
    localStorage.setItem("qf_active_profile", JSON.stringify(activeProfileId));
  }, [profiles, activeProfileId]);
  const q = session[pos],
    attempts = history.length,
    correct = history.filter(x => x.ok).length,
    accuracy = attempts ? Math.round(correct / attempts * 100) : 0;
  const stats = subjects.map(s => {
    const a = history.filter(x => x.subject === s);
    return {
      s,
      n: a.length,
      p: a.length ? Math.round(a.filter(x => x.ok).length / a.length * 100) : 0
    };
  });
  const subjectCount = subjects.filter(s => history.some(x => x.subject === s)).length;
  const xp = correct * 10 + attempts * 2;
  const levelNumber = Math.floor(xp / 100) + 1;
  const achievements = [
    { name: "First Answer", detail: "Complete your first practice question", unlocked: attempts >= 1, icon: "🎯" },
    { name: "Practice Builder", detail: "Record 10 practice attempts", unlocked: attempts >= 10, icon: "📘" },
    { name: "Accuracy Ace", detail: "Reach 80% accuracy across at least 10 attempts", unlocked: attempts >= 10 && accuracy >= 80, icon: "⭐" },
    { name: "Four-Subject Explorer", detail: "Practise Biology, Chemistry, Physics and Mathematics", unlocked: subjectCount === 4, icon: "🧭" },
    { name: "Knowledge Builder", detail: "Record 50 correct answers", unlocked: correct >= 50, icon: "🏅" }
  ];
  const unlockedAchievements = achievements.filter(a => a.unlocked).length;
  useEffect(() => {
    if (!q || revealed || done) return;
    if (round === "Riddles" && !riddleTimerActive) return;
    if (left <= 0) {
      setHistory(v => [...v, { id: uid(), questionId: q.id, subject: q.subject, topic: q.topic, ok: false, seconds: Math.max(0, Math.round((Date.now() - started) / 1000)), date: new Date().toISOString() }]);
      scheduleReview(q.id, false);
      setToast("Time is up. The correct answer is shown below.");
      setRevealed(true);
      return;
    }
    const t = window.setTimeout(() => setLeft(v => v - 1), 1000);
    return () => window.clearTimeout(t);
  }, [left, q, revealed, done, round, riddleTimerActive]);
  useEffect(() => {
    if (!mentalActive || mentalMode !== "Quick Fire") return;
    if (mentalLeft <= 0) {
      const qx = mentalQuestions[mentalIndex % mentalQuestions.length];
      setMentalFeedback("Time is up. Answer: " + qx.answer + ". " + qx.explanation);
      setMentalActive(false);
      setHistory(v => [...v, { id: uid(), subject: qx.topic === "Physics" ? "Physics" : qx.topic === "Chemistry" ? "Chemistry" : "Mathematics", topic: "Mental Math · " + qx.topic, ok: false, seconds: 10, date: new Date().toISOString() }]);
      return;
    }
    const timer = window.setTimeout(() => setMentalLeft(v => v - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [mentalActive, mentalMode, mentalLeft, mentalIndex]);
  const scheduleReview = (questionId: string, wasCorrect: boolean) => {
    setReviewCards(current => {
      const previous = current[questionId] || { dueAt: 0, intervalDays: 0, ease: 2.3, repetitions: 0, lapses: 0, lastGrade: "new" };
      const repetitions = wasCorrect ? previous.repetitions + 1 : 0;
      const intervalDays = wasCorrect ? (previous.repetitions === 0 ? 1 : previous.repetitions === 1 ? 3 : Math.max(4, Math.ceil(previous.intervalDays * previous.ease))) : 1 / 144;
      return { ...current, [questionId]: { ...previous, dueAt: Date.now() + intervalDays * 86400000, intervalDays, repetitions, lapses: previous.lapses + (wasCorrect ? 0 : 1), lastGrade: wasCorrect ? "correct" : "missed" } };
    });
  };
  const gradeReview = (questionId: string, grade: "again" | "hard" | "good" | "easy") => {
    setReviewCards(current => {
      const previous = current[questionId] || { dueAt: 0, intervalDays: 1, ease: 2.3, repetitions: 0, lapses: 0, lastGrade: "new" };
      const intervalDays = grade === "again" ? 1 / 144 : grade === "hard" ? Math.max(1, Math.ceil((previous.intervalDays || 1) * 1.2)) : grade === "good" ? (previous.repetitions === 0 ? 1 : previous.repetitions === 1 ? 3 : Math.max(2, Math.ceil(previous.intervalDays * previous.ease))) : Math.max(2, Math.ceil((previous.intervalDays || 1) * (previous.ease + 0.5)));
      const ease = Math.max(1.3, Math.min(3.0, previous.ease + (grade === "easy" ? 0.15 : grade === "hard" ? -0.1 : grade === "again" ? -0.2 : 0)));
      return { ...current, [questionId]: { ...previous, dueAt: Date.now() + intervalDays * 86400000, intervalDays, ease, repetitions: grade === "again" ? 0 : previous.repetitions + 1, lapses: previous.lapses + (grade === "again" ? 1 : 0), lastGrade: grade } };
    });
  };
  const dueReview = bank.filter(item => reviewCards[item.id] && reviewCards[item.id].dueAt <= Date.now());
  const upcomingReview = bank.filter(item => reviewCards[item.id] && reviewCards[item.id].dueAt > Date.now()).sort((a,b) => reviewCards[a.id].dueAt - reviewCards[b.id].dueAt).slice(0,5);
  const start = () => {
    const pool = bank.filter(x => x.round === round && (subject === "All subjects" || x.subject === subject) && (level === "All levels" || x.level === level));
    if (!pool.length) {
      setToast("No questions match this subject, round and difficulty. Adjust a filter or add matching questions to the bank.");
      return;
    }
    const shuffledPool = [...pool];
    for (let i = shuffledPool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [shuffledPool[i], shuffledPool[j]] = [shuffledPool[j], shuffledPool[i]]; }
    setSession(shuffledPool.slice(0, Math.min(qty, shuffledPool.length)));
    setPos(0);
    setAnswer("");
    setRevealed(false);
    setHint(false);
    setClueCount(1);
    setRiddleTimerActive(false);
    setDone(false);
    setScore(0);
    setLeft(round === "Problem of the Day" ? 240 : Math.min(limit, 10));
    setStarted(Date.now());
    setTurn(0);
    setPage("Train");
  };
  const submit = () => {
    if (!q || revealed || !answer.trim()) return;
    const ok = same(answer, q.answer) || q.answer === "False" && norm(answer) === "false" || q.answer === "True" && norm(answer) === "true";
    const elapsed = Math.round((Date.now() - started) / 1000);
    const points = ok ? round === "Problem of the Day" ? 10 : round === "Speed Race" ? 3 : round === "True / False" ? 2 : round === "Riddles" ? Math.max(3, 6 - clueCount) : 3 : round === "True / False" || round === "Speed Race" ? -1 : 0;
    setScore(v => v + points);
    setHistory(v => [...v, {
      id: uid(),
      questionId: q.id,
      subject: q.subject,
      topic: q.topic,
      ok,
      seconds: elapsed,
      date: new Date().toISOString()
    }]);
    scheduleReview(q.id, ok);
    setRevealed(true);
  };
  const next = () => {
    if (pos + 1 >= session.length) {
      setDone(true);
      return;
    }
    setPos(v => v + 1);
    setAnswer("");
    setRevealed(false);
    setHint(false);
    setClueCount(1);
    setRiddleTimerActive(false);
    setLeft(round === "Problem of the Day" ? 240 : round === "Riddles" ? 30 : Math.min(limit, 10));
    setStarted(Date.now());
    if (style === "Team rotation") setTurn(v => (v + 1) % Math.max(1, members.length));
  };
  const exportBank = () => {
    const blob = new Blob([JSON.stringify(bank, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "quizforge-question-bank.json";
    a.click();
    URL.revokeObjectURL(url);
  };
  const importBank = (f?: File) => {
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) {
      setToast("Import rejected: keep question-bank files below 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => setToast("Import failed: the selected file could not be read.");
    reader.onload = () => {
      try {
        const data: unknown = JSON.parse(String(reader.result));
        const result = validateImportedQuestionBank(data, bank.map(item => item.id), uid);
        if (result.ok === false) {
          setToast("Import rejected: " + result.error);
          return;
        }
        setBank(current => [...current, ...result.questions]);
        setToast(result.questions.length + " validated question(s) imported. Existing IDs were protected.");
      } catch {
        setToast("Import failed: the file is not valid JSON.");
      }
    };
    reader.readAsText(f);
  };
  const addQuestion = () => {
    if (!draft.topic.trim() || !draft.prompt.trim() || !draft.answer.trim()) {
      setToast("Enter a topic, question and answer.");
      return;
    }
    setBank(v => [{
      ...draft,
      id: uid(),
      source: "Team-authored; coach verification pending."
    } as Q, ...v]);
    setDraft(v => ({
      ...v,
      topic: "",
      prompt: "",
      answer: "",
      explanation: ""
    }));
    setToast("Question added.");
  };
  const switchProfile = (id: string) => {
    if (id === activeProfileId) return;
    const next = profiles.find(p => p.id === id);
    if (!next) return;
    setProfiles(current => current.map(p => p.id === activeProfileId ? { ...p, history } : p));
    setActiveProfileId(id);
    setReviewCards(load("qf_review_" + id, {}));
    setHistory(next.history || []);
    setPage("Home");
    setSession([]);
    setDone(false);
    setRevealed(false);
    setAnswer("");
    setHint(false);
    setRiddleTimerActive(false);
    setMentalActive(false);
    setMentalAnswer("");
    setMentalFeedback("");
    setMentalIndex(0);
    setMentalOrder([]);
    setMentalScore(0);
    setMentalLeft(10);
    TextToSpeech.stop().catch(() => {});
    setToast("Switched to " + next.name + ". Your personal progress is loaded.");
  };
  const createProfile = () => {
    const name = newProfileName.trim();
    if (!name) { setToast("Enter a profile name first."); return; }
    if (profiles.some(p => p.name.toLowerCase() === name.toLowerCase())) { setToast("That profile name already exists."); return; }
    const profile = { id: uid(), name, history: [] };
    setProfiles(current => [...current.map(p => p.id === activeProfileId ? { ...p, history } : p), profile]);
    setActiveProfileId(profile.id);
    setReviewCards({});
    setHistory([]);
    setNewProfileName("");
    setPage("Home");
    setSession([]);
    setDone(false);
    setRevealed(false);
    setAnswer("");
    setHint(false);
    setRiddleTimerActive(false);
    setMentalActive(false);
    setMentalAnswer("");
    setMentalFeedback("");
    setMentalIndex(0);
    setMentalOrder([]);
    setMentalScore(0);
    setMentalLeft(10);
    TextToSpeech.stop().catch(() => {});
    setToast("Profile created. Your progress starts separately.");
  };
  const nav = ["Home", "Train", "Mental Math", "Voice Coach", "Physics", "Chemistry", "Team room", "Performance", "Question bank", "Profiles", "Review Lab"];
  const card = "rounded-2xl border border-white/10 bg-white/[.04] p-5";
  const btn = "rounded-xl bg-cyan-300 px-5 py-3 font-bold text-slate-950 hover:bg-cyan-200";
  const roundGuidance = round === "Problem of the Day" ? "OFFICIAL FORMAT: One multi-step problem is given to all teams. Teams work together for 4 minutes and present a solution for adjudication, up to 10 points. APP LIMIT: this solo drill checks the submitted answer and cannot award partial working marks." : round === "Riddles" ? "OFFICIAL FORMAT: Four riddles per contest. Clues are revealed progressively; teams may buzz after each clue. A wrong attempt removes that team from that riddle. Scoring: 5 points on clue 1, 4 on clue 2, and 3 on clue 3 onward; no partial credit. After buzzing, contestants must begin answering within 3 seconds. APP TRAINING RULE: answer is allowed after any clue; a 30-second answer window starts only after the final clue (4–6 clues). That 30-second window is not an official NSMQ rule." : round === "True / False" ? "OFFICIAL FORMAT: Teams answer statements in turn. Correct = +2; wrong = −1. A team may decline, allowing the statement to pass to the other teams as a bonus. Standard response time is 10 seconds, or 30 seconds for calculations. Solo practice applies the +2/−1 scoring but does not simulate passing to rival teams." : round === "Speed Race" ? "OFFICIAL FORMAT: A question is open to all teams. The first correct response can earn 3 points; after an incorrect response, the next eligible team can earn 2, then the next 1. Wrong answers attract −1. After buzzing, a team has 3 seconds to begin its answer. Solo practice uses a 10-second response drill and +3/−1 scoring; it cannot simulate rival buzzer order." : "OFFICIAL FORMAT: Questions cover Biology, Chemistry, Physics and Mathematics. A correct direct answer earns 3 points. Teams have 10 seconds for non-calculation questions and 30 seconds for calculations. An unanswered or wrong question can be offered to the other teams as a bonus; a bonus answer earns +1 if correct or −1 if wrong. Solo practice awards +3 for a correct direct answer; opponent bonus transfers are not simulated.";
  return <div className="min-h-screen bg-[#080d18] text-slate-100"><div className="mx-auto flex min-h-screen max-w-[1440px]">
 <aside className="hidden w-60 shrink-0 border-r border-white/10 bg-slate-950/70 p-5 lg:flex lg:flex-col"><div className="mb-9 flex items-center gap-3"><img src="/juass-crest.png" alt="Official JUASS school crest" className="h-12 w-12 rounded-xl bg-white p-1 object-contain" onError={e => { e.currentTarget.style.display = "none"; }} /><div><b>QUIZFORGE</b><div className="text-[10px] uppercase tracking-widest text-cyan-300">JUABEN SHS · NSMQ LAB</div><div className="text-[9px] text-slate-500">School-branded practice</div></div></div><div className="mb-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">Workspace</div>{nav.map((n, i) => <button key={n} onClick={() => setPage(n)} className={"mb-1 rounded-xl px-3 py-3 text-left text-sm " + (page === n ? "bg-cyan-300/10 text-cyan-200" : "text-slate-400 hover:bg-white/5")}>{["⌂", "ϟ", "∑", "♫", "⚛", "⚗", "♟", "▥", "▤", "👤", "↻"][i]}　{n}</button>)}<div className="mt-auto rounded-xl bg-cyan-300/5 p-4 text-xs leading-5 text-slate-400"><b className="text-cyan-200">TRAIN WITH PURPOSE</b><p className="mt-2">Short drills. Honest feedback. Better team decisions.</p></div></aside>
 <main className="min-w-0 flex-1 px-4 pb-24 pt-5 sm:px-7 lg:px-9 lg:pb-10"><header className="mb-7 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><img src="https://www.juass.online/assets/images/logo2.png" alt="Juaben Senior High School crest" className="h-14 w-14 rounded-xl bg-white p-1 object-contain shadow-lg" onError={e => { e.currentTarget.style.display = "none"; }} /><div><div className="text-xs font-bold uppercase tracking-widest text-cyan-300">Juaben Senior High School / Ghana</div><div className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500">Made by King Ace Himself</div><h1 className="mt-1 text-2xl font-black sm:text-3xl">{page === "Home" ? "Your training dashboard" : page}</h1><p className="mt-1 text-sm text-slate-400">{team} · Independent team practice</p><button onClick={() => setPage("Profiles")} className="mt-2 rounded-lg border border-cyan-300/30 bg-cyan-300/10 px-3 py-1.5 text-xs font-bold text-cyan-200">👤 {activeProfile?.name || "Student"} · Switch profile</button></div></div><span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-2 text-xs text-emerald-200">● Saved on this device</span></header>
 {toast && <div className="mb-4 flex justify-between rounded-xl border border-cyan-300/20 bg-cyan-300/10 p-3 text-sm text-cyan-100">{toast}<button onClick={() => setToast("")}>×</button></div>}
 {page === "Profiles" && <div className="space-y-5"><section className={card}><div className="text-xs font-bold uppercase tracking-widest text-cyan-300">Personal learning spaces</div><h2 className="mt-2 text-2xl font-black">Choose your profile</h2><p className="mt-2 text-sm leading-6 text-slate-400">Each student gets a separate practice history, accuracy record, XP level and achievement progress. The school question bank and team setup remain shared on this device.</p><div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{profiles.map(p => { const active = p.id === activeProfileId; const count = (p.history || []).length; const wins = (p.history || []).filter((x:any) => x.ok).length; return <div key={p.id} className={"rounded-2xl border p-4 " + (active ? "border-cyan-300/40 bg-cyan-300/10" : "border-white/10 bg-slate-950/50")}><div className="flex items-center justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-300/10 text-xl">👤</span>{active && <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-200">Active</span>}</div><h3 className="mt-3 text-lg font-bold">{p.name}</h3><p className="mt-1 text-xs text-slate-400">{count} attempts · {wins} correct</p><button onClick={() => switchProfile(p.id)} disabled={active} className={"mt-4 w-full rounded-xl px-3 py-2 text-sm font-bold " + (active ? "bg-white/5 text-slate-500" : "bg-cyan-300 text-slate-950")}>{active ? "Currently selected" : "Switch to profile"}</button></div>; })}</div></section><section className={card}><h3 className="text-lg font-bold">Create a student profile</h3><p className="mt-1 text-xs text-slate-400">Use a first name, nickname or team alias. Do not enter passwords or sensitive personal information.</p><div className="mt-4 flex flex-col gap-2 sm:flex-row"><input value={newProfileName} onChange={e => setNewProfileName(e.target.value)} maxLength={30} placeholder="Enter profile name" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-cyan-300" /><button onClick={createProfile} className={btn}>Create profile</button></div></section><div className="rounded-xl border border-amber-300/20 bg-amber-300/5 p-4 text-xs leading-5 text-amber-100/80"><b>Shared-device privacy note:</b> Profiles separate app progress, but they are not password-protected accounts. Anyone using this device may be able to switch profiles and view their records. Data stays in this app on this device; clearing app storage can erase it. Export/backup and secure sign-in can be considered for a future version.</div></div>}
 {page === "Home" && <div className="space-y-5"><section className="relative isolate overflow-hidden rounded-3xl border border-cyan-300/25 p-6 shadow-2xl sm:p-9" style={{backgroundImage:"linear-gradient(90deg,rgba(4,10,23,.96) 0%,rgba(4,10,23,.78) 55%,rgba(4,10,23,.52) 100%),url(/images/nsmq-arena.jpg)",backgroundSize:"cover",backgroundPosition:"center"}}><div className="relative z-10"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-cyan-200"><span className="rounded-full border border-cyan-200/40 bg-cyan-200/10 px-2 py-1">JUASS</span><span>NSMQ Training Arena</span></div><h2 className="mt-4 text-3xl font-black sm:text-4xl">Think faster.<br /><span className="text-cyan-300">Reason deeper.</span></h2><p className="mt-3 max-w-xl text-sm leading-6 text-slate-200">Train for the National Science & Maths Quiz with focused rounds, team rotation and feedback after every answer.</p><div className="mt-2 text-[10px] uppercase tracking-widest text-slate-400">Independent practice · Not an official NSMQ product</div><button onClick={() => setPage("Train")} className={"mt-6 " + btn}>Enter training arena →</button></div></section>
 <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">{[{
              l: "Team accuracy",
              v: accuracy + "%",
              s: correct + " correct answers"
            }, {
              l: "Attempts",
              v: attempts,
              s: "Saved practice history"
            }, {
              l: "Question bank",
              v: bank.length,
              s: "Original + team-added"
            }, {
              l: "Team members",
              v: members.length,
              s: "Roster"
            }].map(x => <div key={x.l} className={card}><div className="text-xs text-slate-400">{x.l}</div><div className="mt-2 text-3xl font-black">{x.v}</div><div className="mt-1 text-xs text-slate-500">{x.s}</div></div>)}</section>
 <section className={card}><div className="flex flex-wrap items-center justify-between gap-3"><div><div className="text-xs font-bold uppercase tracking-widest text-cyan-300">Your progress</div><h3 className="mt-1 text-xl font-black">Level {levelNumber} · {xp} XP</h3><p className="mt-1 text-xs text-slate-500">Earn XP by answering questions and building reliable knowledge.</p></div><div className="rounded-xl bg-cyan-300/10 px-4 py-3 text-center"><div className="text-2xl font-black text-cyan-200">{unlockedAchievements}/{achievements.length}</div><div className="text-[10px] uppercase tracking-widest text-slate-400">Badges earned</div></div></div><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{achievements.map(a => <div key={a.name} className={"rounded-xl border p-3 " + (a.unlocked ? "border-cyan-300/30 bg-cyan-300/10" : "border-white/10 bg-slate-900/60 opacity-70")}><div className="flex items-center gap-2"><span className="text-xl">{a.icon}</span><b className="text-sm">{a.name}</b></div><p className="mt-2 text-xs leading-5 text-slate-400">{a.detail}</p><div className={"mt-2 text-[10px] font-bold uppercase tracking-wider " + (a.unlocked ? "text-cyan-200" : "text-slate-600")}>{a.unlocked ? "Unlocked" : "In progress"}</div></div>)}</div><p className="mt-3 text-[10px] leading-5 text-slate-600">XP and badges are personal progress indicators, not official NSMQ scores or school rankings.</p></section><section className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]"><div className={card}><h3 className="font-bold">Choose a training format</h3><p className="mb-4 mt-1 text-xs text-slate-500">Train the skill each round demands</p><div className="grid gap-3 sm:grid-cols-2">{rounds.map((r, i) => <button key={r} onClick={() => {
                  setRound(r);
                  setPage("Train");
                }} className="rounded-xl border border-white/10 bg-slate-900/70 p-4 text-left hover:border-cyan-300/40"><div className="text-xs text-cyan-300">ROUND 0{i + 1}</div><b className="mt-2 block">{r}</b><p className="mt-1 text-xs leading-5 text-slate-500">{["Balanced subject foundations", "Fast recall and response", "Multi-step problem solving", "Precision and judgement", "Progressive scientific clues"][i]}</p></button>)}</div></div><div className={card}><h3 className="font-bold">Subject balance</h3><p className="mt-1 text-xs text-slate-500">Based on recorded attempts</p><div className="mt-5 space-y-4">{stats.map(s => <div key={s.s}><div className="mb-1 flex justify-between text-xs"><span>{s.s}</span><span className="text-cyan-200">{s.n ? s.p + "%" : "Not tested"}</span></div><div className="h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-cyan-300" style={{
                      width: s.p + "%"
                    }} /></div></div>)}</div><button onClick={() => setPage("Performance")} className="mt-5 text-xs font-bold text-cyan-300">View report →</button></div></section>
 <section className={card}><div className="flex justify-between"><div><b>Team room</b><p className="mt-1 text-xs text-slate-500">Roster and rotating turns</p></div><button onClick={() => setPage("Team room")} className="text-xs text-cyan-300">Manage →</button></div><div className="mt-4 flex flex-wrap gap-2">{members.map(m => <span key={m.id} className="rounded-xl bg-slate-900 px-3 py-2 text-sm">{m.name} <span className="text-xs text-slate-500">· {m.role}</span></span>)}</div></section></div>}
 {(["Physics", "Chemistry"].includes(page)) && <section className="relative isolate mb-5 overflow-hidden rounded-3xl border border-cyan-200/20 bg-slate-950 p-5 sm:p-8" style={{backgroundImage:page === "Physics" ? "linear-gradient(90deg,rgba(3,10,22,.95),rgba(3,10,22,.72)),url(/images/physics-atom.jpg)" : "linear-gradient(90deg,rgba(3,10,22,.95),rgba(3,10,22,.72)),url(/images/chemistry-molecules.jpg)",backgroundSize:"cover",backgroundPosition:"center"}}><div className="relative z-10"><div className="text-xs font-bold uppercase tracking-widest text-cyan-200">Juaben SHS · Subject workspace</div><h2 className="mt-2 text-3xl font-black">{page} Lab</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-200">{page === "Physics" ? "Explore physical principles, solve quantitative problems and strengthen scientific reasoning." : "Build chemical understanding through concepts, equations, calculations and practical reasoning."}</p><div className="mt-5 flex flex-wrap gap-3"><button onClick={() => {setSubject(page);setRound("Fundamentals");setPage("Train");}} className={btn}>Start {page} practice →</button><button onClick={() => setPage("Question bank")} className="rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-bold text-white">Browse question bank</button></div><div className="mt-6 grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-white/15 bg-black/30 p-4 backdrop-blur-sm"><div className="text-xs text-cyan-100">Questions currently available</div><div className="mt-1 text-2xl font-black">{bank.filter(x => x.subject === page).length}</div></div><div className="rounded-xl border border-white/15 bg-black/30 p-4 backdrop-blur-sm"><div className="text-xs text-cyan-100">Your recorded attempts</div><div className="mt-1 text-2xl font-black">{history.filter(x => x.subject === page).length}</div></div></div></div></section>}
 {page === "Train" && (!session.length || done) && <div className="mx-auto max-w-3xl rounded-3xl border border-white/10 bg-white/[.04] p-5 sm:p-8"><div className="text-xs font-bold uppercase tracking-widest text-cyan-300">Drill configuration</div><h2 className="mt-2 text-2xl font-black">{round} practice</h2><p className="mt-2 text-sm text-slate-400">Select your training setup and start.</p><div className="mt-5 rounded-xl bg-cyan-300/5 p-4 text-xs leading-5 text-slate-400">{roundGuidance}</div><button onClick={start} className={"mt-5 w-full " + btn}>Start session →</button></div>}
 {page === "Review Lab" && <div className="mx-auto max-w-4xl space-y-5"><section className="rounded-3xl border border-cyan-300/20 bg-gradient-to-br from-[#10283b] to-[#21183e] p-6"><div className="text-xs font-bold uppercase tracking-widest text-cyan-200">Personal revision engine</div><h2 className="mt-2 text-3xl font-black">Review what matters.</h2><p className="mt-2 text-sm leading-6 text-slate-300">Questions you miss return sooner. Questions you recall reliably return after longer intervals. Your schedule is saved separately for each student profile on this device.</p><div className="mt-4 flex flex-wrap gap-3"><div className="rounded-xl bg-black/25 px-4 py-3"><div className="text-2xl font-black">{dueReview.length}</div><div className="text-xs text-slate-400">Due now</div></div><div className="rounded-xl bg-black/25 px-4 py-3"><div className="text-2xl font-black">{Object.keys(reviewCards).length}</div><div className="text-xs text-slate-400">Scheduled</div></div></div></section><section className={card}><h3 className="font-bold">Due for review</h3><p className="mt-1 text-xs text-slate-500">Try to recall the answer before opening each question.</p>{!dueReview.length && <p className="mt-4 rounded-xl bg-slate-900 p-4 text-sm text-slate-400">Nothing is due right now. Complete more drills and missed questions will enter this queue. You can return later for scheduled reviews.</p>}<div className="mt-4 space-y-3">{dueReview.map(item => <details key={item.id} className="rounded-xl border border-white/10 bg-slate-900/70 p-4"><summary className="cursor-pointer"><div className="text-xs font-bold text-cyan-200">{item.subject} · {item.topic}</div><div className="mt-2 text-sm font-semibold leading-6">{item.prompt}</div><div className="mt-2 text-[10px] text-slate-500">Tap to reveal the answer and grade your recall</div></summary><div className="mt-4 border-t border-white/10 pt-4"><p className="text-sm"><b>Answer:</b> {item.answer}</p><p className="mt-2 text-sm leading-6 text-slate-300">{item.explanation}</p><label className="mt-4 block text-xs text-slate-400">Classify the difficulty you experienced<select value={reviewCards[item.id]?.errorType || ""} onChange={e=>setReviewCards(current=>({...current,[item.id]:{...current[item.id],errorType:e.target.value}}))} className="mt-2 w-full rounded-xl border border-white/10 bg-[#080d18] p-3 text-sm text-white"><option value="">Choose a mistake type (optional)</option><option>Concept gap</option><option>Formula selection</option><option>Calculation or arithmetic</option><option>Units or significant figures</option><option>Question misread</option><option>Recall or keyword</option></select></label><div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4"><button onClick={()=>gradeReview(item.id,"again")} className="rounded-lg bg-rose-400/15 px-3 py-2 text-xs font-bold text-rose-200">Again · 10 min</button><button onClick={()=>gradeReview(item.id,"hard")} className="rounded-lg bg-amber-300/15 px-3 py-2 text-xs font-bold text-amber-100">Hard</button><button onClick={()=>gradeReview(item.id,"good")} className="rounded-lg bg-cyan-300/15 px-3 py-2 text-xs font-bold text-cyan-100">Good</button><button onClick={()=>gradeReview(item.id,"easy")} className="rounded-lg bg-emerald-300/15 px-3 py-2 text-xs font-bold text-emerald-100">Easy</button></div></div></details>)}</div></section><section className={card}><h3 className="font-bold">Coming up</h3>{!upcomingReview.length ? <p className="mt-2 text-xs text-slate-500">No future reviews scheduled yet.</p> : <div className="mt-3 space-y-2">{upcomingReview.map(item=><div key={item.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-900 p-3"><div className="min-w-0"><div className="text-sm font-semibold">{item.topic}</div><div className="text-xs text-slate-500">{item.subject}</div></div><span className="shrink-0 text-xs text-cyan-200">{new Date(reviewCards[item.id].dueAt).toLocaleString()}</span></div>)}</div>}</section><p className="text-[10px] leading-5 text-slate-600">Scheduling is a transparent practice heuristic inspired by spaced-retrieval research, not a validated prediction of memory strength. Review dates are estimates; they do not measure mastery or guarantee exam performance.</p></div>}
 {page === "Mental Math" && <div className="mx-auto max-w-3xl space-y-5"><section className="rounded-3xl border border-cyan-300/20 bg-gradient-to-br from-[#10283b] to-[#21183e] p-6"><div className="text-xs font-bold uppercase tracking-widest text-cyan-200">Juaben SHS · Mental Math Arena</div><h2 className="mt-2 text-3xl font-black">Calculate under pressure.</h2><p className="mt-2 text-sm text-slate-300">Build speed and accuracy across mathematics and science calculations.</p></section><section className={card}><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{["Quick Fire","Accuracy Mode","Mixed Challenge","Team Relay"].map(m => <button key={m} onClick={() => {setMentalMode(m);setMentalActive(false);setMentalFeedback("");setMentalIndex(0);setMentalScore(0);setMentalLeft(10);setMentalAnswer("");reshuffleMental();}} className={"rounded-xl border p-3 text-xs font-bold " + (mentalMode===m ? "border-cyan-300 bg-cyan-300/10 text-cyan-200" : "border-white/10 text-slate-400")}>{m}</button>)}</div><div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400"><span>{mentalMode} · {mentalQuestions[mentalIndex % mentalQuestions.length].topic}</span><span>Score: {mentalScore} · Question {(mentalIndex % mentalQuestions.length)+1}/{mentalQuestions.length}</span></div><div className="mt-4 rounded-2xl bg-slate-900 p-5 sm:p-7"><div className="text-xs uppercase tracking-widest text-cyan-300">Solve</div><h3 className="mt-3 text-2xl font-black leading-relaxed">{mentalQuestions[mentalIndex % mentalQuestions.length].prompt}</h3><div className="mt-3 flex flex-wrap gap-2"><button onClick={()=>speakText(mentalQuestions[mentalIndex % mentalQuestions.length].prompt, true)} className="rounded-lg border border-cyan-300/30 px-3 py-2 text-xs font-bold text-cyan-200">🔊 Read question</button><button onClick={()=>TextToSpeech.stop()} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">Stop voice</button></div>{mentalMode === "Quick Fire" && <div className="mt-3 text-sm font-bold text-amber-200">Time remaining: {mentalLeft}s</div>}{mentalMode === "Team Relay" && <div className="mt-2 text-xs text-cyan-200">Answering: {members[mentalTurn % Math.max(1,members.length)]?.name || "Team member"}</div>}<input value={mentalAnswer} onChange={e=>setMentalAnswer(e.target.value)} disabled={!!mentalFeedback} placeholder="Enter your answer…" className="mt-5 w-full rounded-xl border border-white/10 bg-[#080d18] p-4 text-base text-white outline-none focus:border-cyan-300"/>{mentalFeedback && <div className="mt-4 rounded-xl border border-cyan-300/20 bg-cyan-300/10 p-4 text-sm leading-6 text-slate-200">{mentalFeedback}</div>}<div className="mt-4 flex flex-wrap gap-2">{!mentalActive && !mentalFeedback && <button onClick={()=>{if(!mentalOrder.length)reshuffleMental();setMentalActive(true);setMentalStartedAt(Date.now());setMentalLeft(mentalMode==="Quick Fire"?10:9999);}} className={btn}>Start question</button>}{!mentalFeedback && <button onClick={()=>{const qx=mentalQuestions[mentalIndex % mentalQuestions.length];if(!mentalActive || !mentalAnswer.trim())return;const ok=norm(mentalAnswer)===norm(qx.answer);const elapsed=Math.max(0,Math.round((Date.now()-mentalStartedAt)/1000));setMentalFeedback(ok ? "Correct. " + qx.explanation : "Not quite. Answer: " + qx.answer + ". " + qx.explanation);if(ok)setMentalScore(s=>s+1);setHistory(v=>[...v,{id:uid(),subject:qx.topic==="Physics"?"Physics":qx.topic==="Chemistry"?"Chemistry":"Mathematics",topic:"Mental Math · "+qx.topic,ok,seconds:elapsed,date:new Date().toISOString()}]);setMentalActive(false);}} disabled={!mentalActive || !mentalAnswer.trim()} className="rounded-xl border border-white/10 px-4 py-3 text-sm font-bold disabled:opacity-40">Check answer</button>}{mentalFeedback && <button onClick={()=>{setMentalAnswer("");setMentalFeedback("");setMentalLeft(10);setMentalActive(false);if(mentalIndex+1>=mentalQuestions.length){reshuffleMental();}else{setMentalIndex(i=>i+1);}if(mentalMode==="Team Relay")setMentalTurn(t=>(t+1)%Math.max(1,members.length));}} className={btn}>Next question →</button>}</div></div><p className="mt-4 text-xs leading-5 text-slate-500">Accuracy Mode is untimed. Quick Fire uses a 10-second response window. Each new practice session shuffles the question order. Mixed Challenge combines topics. Team Relay rotates the answering contestant. Original practice examples; teacher review recommended.</p></section></div>}
 {page === "Voice Coach" && <div className="mx-auto max-w-3xl space-y-5"><section className="rounded-3xl border border-cyan-300/20 bg-gradient-to-br from-[#10283b] to-[#21183e] p-6"><div className="text-xs font-bold uppercase tracking-widest text-cyan-200">QUIZFORGE · Audio learning</div><h2 className="mt-2 text-3xl font-black">Voice Coach</h2><p className="mt-2 text-sm leading-6 text-slate-300">Listen to questions, practise pronunciation and hear explanations. Available voices depend on the speech engine installed on this Android device.</p></section><section className={card}><div className="text-sm font-bold">English voice</div><p className="mt-1 text-xs text-slate-400">Choose an installed voice, then preview it before practice.</p><select value={speechVoice} onChange={e=>setSpeechVoice(Number(e.target.value))} className="mt-3 w-full rounded-xl border border-white/10 bg-slate-900 p-3 text-sm text-white"><option value={-1}>System default</option>{speechVoices.map((v,i)=><option key={v.lang+"-"+v.name+"-"+i} value={v.engineIndex}>{v.name} · {v.lang}{v.localService?" · on-device":" · network"}</option>)}</select><div className="mt-5 flex items-center justify-between"><label className="text-sm font-semibold">Speaking speed</label><span className="text-xs text-cyan-200">{speechRate.toFixed(2)}×</span></div><input aria-label="Speaking speed" type="range" min="0.82" max="1.15" step="0.03" value={speechRate} onChange={e=>setSpeechRate(Number(e.target.value))} className="mt-3 w-full"/><div className="mt-4 flex flex-wrap gap-2"><button onClick={()=>speakText("Welcome to QUIZFORGE. Listen carefully, think clearly, and give your best answer.",false)} className={btn}>▶ Preview voice</button><button onClick={()=>TextToSpeech.stop()} className="rounded-xl border border-white/10 px-4 py-3 text-sm font-bold">Stop</button></div><p className="mt-4 text-xs leading-5 text-slate-500">{speechReady?"English voices detected on this device.":"No English voice was detected yet. Install an English voice in Android Text-to-speech settings, then reopen this page."} Network voices may require an internet connection; on-device voices are preferable for offline drills.</p></section><section className={card}><h3 className="font-bold">Voice drill features</h3><ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-300"><li>Read questions aloud on demand.</li><li>Repeat questions without revealing the answer.</li><li>Adjust speech speed for listening practice.</li><li>Stop playback immediately when needed.</li><li>Use the selected device voice for question prompts.</li></ul></section></div>}
 {page === "Train" && session.length > 0 && !done && q && <div className="mx-auto max-w-3xl"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><div className="text-xs font-bold uppercase tracking-widest text-cyan-300">{round} · {style}</div><div className="mt-1 text-sm text-slate-400">Question {pos + 1} of {session.length} · {q.subject} / {q.topic}</div></div><div className={"rounded-xl border px-4 py-2 text-lg font-black " + (left <= 5 ? "border-rose-300/30 text-rose-200" : "border-cyan-300/20 text-cyan-200")}>00:{String(left).padStart(2, "0")}</div></div><div className="mb-3 h-1.5 rounded-full bg-white/10"><div className="h-1.5 rounded-full bg-cyan-300" style={{
              width: (pos + 1) / session.length * 100 + "%"
            }} /></div><section className="rounded-3xl border border-white/10 bg-white/[.04] p-5 sm:p-8"><div className="mb-4 flex flex-wrap gap-2"><span className="rounded-full bg-violet-300/10 px-3 py-1 text-xs text-violet-200">{q.subject}</span><span className="rounded-full bg-white/5 px-3 py-1 text-xs text-slate-400">{q.level}</span>{style === "Team rotation" && <span className="rounded-full bg-cyan-300/10 px-3 py-1 text-xs text-cyan-200">Answering: {members[turn]?.name || "Team"}</span>}</div><h2 className="text-xl font-bold leading-relaxed sm:text-2xl">{q.prompt}</h2><div className="mt-3 flex flex-wrap gap-2"><button onClick={()=>speakText(q.prompt, true)} className="rounded-lg border border-cyan-300/30 px-3 py-2 text-xs font-bold text-cyan-200">🔊 Read question</button><button onClick={()=>TextToSpeech.stop()} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">Stop voice</button></div>{q.clues && <div className="mt-5 space-y-2"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-bold uppercase tracking-wider text-cyan-200">Riddle clues · {clueCount}/{q.clues.length}</span>{riddleTimerActive && <span className={"rounded-full px-3 py-1 text-xs font-black tabular-nums " + (left <= 10 ? "bg-rose-400/15 text-rose-200" : "bg-cyan-300/10 text-cyan-200")}>Final answer window: {left}s</span>}</div>{q.clues.slice(0, clueCount).map((c, i) => <div key={i} className="rounded-xl bg-slate-900 p-3 text-sm"><span className="mr-2 text-cyan-300">CLUE {i + 1}</span>{c}</div>)}{clueCount < q.clues.length && <button disabled={revealed} onClick={() => { const nextClue = Math.min(q.clues!.length, clueCount + 1); setClueCount(nextClue); if (nextClue === q.clues!.length) { setLeft(30); setRiddleTimerActive(true); setToast("Final clue revealed. You have 30 seconds to submit."); } }} className="text-xs font-bold text-cyan-300 disabled:opacity-40">Reveal next clue ↓</button>}{!riddleTimerActive && <p className="text-[11px] text-slate-500">No countdown before the final clue. You may submit an answer after any clue.</p>}</div>}{q.options ? <div className="mt-6 grid gap-2 sm:grid-cols-2">{q.options.map((o, i) => <button key={o} disabled={revealed} onClick={() => setAnswer(o)} className={"rounded-xl border p-4 text-left text-sm " + (answer === o ? "border-cyan-300 bg-cyan-300/10" : "border-white/10 bg-slate-900")}>{String.fromCharCode(65 + i)}.　{o}</button>)}</div> : <input value={answer} disabled={revealed} onChange={e => setAnswer(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} placeholder="Type your answer…" className="mt-6 w-full rounded-xl border border-white/10 bg-slate-900 p-4 text-sm text-white outline-none focus:border-cyan-300" />}{!revealed ? <div className="mt-5 flex gap-3"><button onClick={submit} disabled={!answer.trim() || (round === "Riddles" && riddleTimerActive && left <= 0)} className={"flex-1 " + btn}>Submit answer</button>{q.hint && <button onClick={() => setHint(true)} className="rounded-xl border border-white/10 px-4 text-sm">Hint</button>}</div> : <div className="mt-5 rounded-2xl border border-emerald-300/20 bg-emerald-300/10 p-4"><b className="text-emerald-200">{same(answer, q.answer) ? "Correct answer" : "Review this one"}</b><p className="mt-2 text-sm">Correct answer: <b>{q.answer}</b></p><p className="mt-2 text-sm leading-6 text-slate-300">{q.explanation}</p><button onClick={()=>speakText("Correct answer: "+q.answer+". "+q.explanation,false)} className="mt-3 rounded-lg border border-cyan-300/30 px-3 py-2 text-xs font-bold text-cyan-200">🔊 Read explanation</button><button onClick={next} className="mt-4 w-full rounded-xl bg-emerald-300 py-3 font-bold text-slate-950">{pos + 1 === session.length ? "Finish session" : "Next question →"}</button></div>}</section><div className="mt-3 flex justify-between text-xs text-slate-500"><span>Session points: {score}</span><button onClick={() => setDone(true)} className="text-rose-300">End session</button></div></div>}
 {page === "Team room" && <div className="grid gap-5 xl:grid-cols-2"><section className={card}><h2 className="font-bold">Team identity</h2><label className="mt-4 block text-xs text-slate-400">Team name<input value={team} onChange={e => setTeam(e.target.value.toUpperCase())} className="mt-2 w-full rounded-xl border border-white/10 bg-slate-900 p-3 text-sm text-white" /></label><h3 className="mt-6 font-bold">Roster & roles</h3><div className="mt-3 space-y-2">{members.map(m => <div key={m.id} className="flex items-center justify-between rounded-xl bg-slate-900 p-3"><div><b className="text-sm">{m.name}</b><div className="text-xs text-slate-500">{m.role}</div></div><button onClick={() => setMembers(v => v.filter(x => x.id !== m.id))} className="text-xs text-rose-300">Remove</button></div>)}</div><div className="mt-4 flex gap-2"><input value={newMember} onChange={e => setNewMember(e.target.value)} placeholder="Add member" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-900 p-3 text-sm" /><button onClick={() => {
                if (newMember.trim()) {
                  setMembers(v => [...v, {
                    id: uid(),
                    name: newMember.trim(),
                    role: v.length ? "Contestant" : "Captain"
                  }]);
                  setNewMember("");
                }
              }} className={btn}>Add</button></div></section><section className={card}><h2 className="font-bold">Team session protocol</h2><div className="mt-4 space-y-4 text-sm text-slate-300">{["Set the round and timer before starting.", "Rotate the answering turn fairly across members.", "Discuss the reasoning after each answer.", "Use the performance report to select the next weak topic."].map((x, i) => <div key={x} className="flex gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-cyan-300/10 text-cyan-200">{i + 1}</span><p className="pt-1">{x}</p></div>)}</div></section></div>}
 {page === "Performance" && <div className="space-y-5"><section className="grid grid-cols-2 gap-3 xl:grid-cols-4">{[{
              l: "Accuracy",
              v: accuracy + "%"
            }, {
              l: "Attempts",
              v: attempts
            }, {
              l: "Correct",
              v: correct
            }, {
              l: "Avg. response",
              v: (attempts ? Math.round(history.reduce((a, x) => a + x.seconds, 0) / attempts) : 0) + "s"
            }].map(x => <div key={x.l} className={card}><div className="text-xs text-slate-400">{x.l}</div><div className="mt-2 text-3xl font-black">{x.v}</div></div>)}</section><section className={card}><h2 className="font-bold">Subject performance</h2><div className="mt-5 grid gap-4 sm:grid-cols-2">{stats.map(s => <div key={s.s} className="rounded-xl bg-slate-900 p-4"><div className="flex justify-between"><b>{s.s}</b><span className="text-cyan-200">{s.p}%</span></div><div className="mt-3 h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-cyan-300" style={{
                    width: s.p + "%"
                  }} /></div><div className="mt-2 text-xs text-slate-500">{s.n} attempts</div></div>)}</div></section><section className={card}><div className="flex justify-between"><h2 className="font-bold">Recent attempts</h2><button onClick={() => setHistory([])} className="text-xs text-rose-300">Clear history</button></div>{history.length === 0 ? <p className="mt-4 text-sm text-slate-500">Complete a drill to create your first report.</p> : <div className="mt-4 space-y-2">{[...history].reverse().slice(0, 25).map(x => <div key={x.id} className="flex justify-between rounded-xl bg-slate-900 p-3"><div><b className="text-sm">{x.topic}</b><div className="text-xs text-slate-500">{x.subject} · {new Date(x.date).toLocaleDateString()}</div></div><span className={x.ok ? "text-emerald-200" : "text-rose-200"}>{x.ok ? "Correct" : "Review"}</span></div>)}</div>}</section></div>}
 {page === "Question bank" && <div className="grid gap-5 xl:grid-cols-[.9fr_1.1fr]"><section className={card}><h2 className="font-bold">Add a team question</h2><p className="mt-1 text-xs text-slate-500">Add teacher-approved questions for future drills.</p><div className="mt-4 space-y-3">{[{
                l: "Subject",
                k: "subject",
                opts: subjects
              }, {
                l: "Round",
                k: "round",
                opts: rounds
              }, {
                l: "Difficulty",
                k: "level",
                opts: ["Foundation", "Intermediate", "Advanced"]
              }].map(x => <label key={x.k} className="block text-xs text-slate-400">{x.l}<select value={(draft as any)[x.k]} onChange={e => setDraft(v => ({
                  ...v,
                  [x.k]: e.target.value
                }))} className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 p-3 text-sm text-white">{x.opts.map(o => <option key={o}>{o}</option>)}</select></label>)}{[{
                l: "Topic",
                k: "topic"
              }, {
                l: "Question",
                k: "prompt"
              }, {
                l: "Correct answer",
                k: "answer"
              }, {
                l: "Explanation",
                k: "explanation"
              }].map(x => <label key={x.k} className="block text-xs text-slate-400">{x.l}{x.k === "prompt" || x.k === "explanation" ? <textarea value={(draft as any)[x.k]} onChange={e => setDraft(v => ({
                  ...v,
                  [x.k]: e.target.value
                }))} rows={3} className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 p-3 text-sm text-white" /> : <input value={(draft as any)[x.k]} onChange={e => setDraft(v => ({
                  ...v,
                  [x.k]: e.target.value
                }))} className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 p-3 text-sm text-white" />}</label>)}<button onClick={addQuestion} className={"w-full " + btn}>Add to question bank</button></div></section><section className={card}><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold">Question bank</h2><p className="mt-1 text-xs text-slate-500">{bank.length} questions · locally saved</p></div><div className="flex gap-2"><button onClick={exportBank} className="rounded-lg border border-white/10 px-3 py-2 text-xs">Export JSON</button><label className="cursor-pointer rounded-lg border border-white/10 px-3 py-2 text-xs">Import JSON<input type="file" accept="application/json" className="hidden" onChange={e => importBank(e.target.files?.[0])} /></label></div></div><div className="mt-4 space-y-2">{bank.map(x => <details key={x.id} className="rounded-xl bg-slate-900 p-3"><summary className="cursor-pointer"><div className="text-xs font-bold text-cyan-200">{x.subject} · {x.topic} · {x.round}</div><div className="mt-1 text-sm font-semibold">{x.prompt}</div></summary><div className="mt-3 border-t border-white/10 pt-3 text-xs leading-5 text-slate-400"><b className="text-slate-200">Answer: {x.answer}</b><p className="mt-1">{x.explanation}</p><p className="mt-2 text-[10px] text-slate-600">{x.source}</p><button onClick={() => setBank(v => v.filter(q => q.id !== x.id))} className="mt-2 text-rose-300">Remove</button></div></details>)}</div></section></div>}
 <footer className="mt-10 border-t border-white/10 pt-5 text-[10px] leading-5 text-slate-600"><div className="mb-2 font-bold uppercase tracking-widest text-cyan-300">Made by King Ace Himself</div>Independent practice prototype; not affiliated with Primetime or the official NSMQ. Seed questions are original demonstration items, not official past questions. Have a teacher verify academic content before competition use. Student data is stored on this device. Visual credits: JUASS crest from the school website; science and auditorium photographs from Unsplash. Images load online; the app retains dark colour fallbacks when offline.</footer></main>
 <nav className="fixed bottom-0 left-0 right-0 z-20 flex justify-around border-t border-white/10 bg-[#080d18]/95 px-1 py-2 backdrop-blur lg:hidden">{nav.map((n, i) => <button key={n} onClick={() => setPage(n)} className={"flex flex-col items-center gap-1 px-2 py-1 text-[10px] " + (page === n ? "text-cyan-200" : "text-slate-500")}><span className="text-lg">{["◈", "ϟ", "∑", "♫", "⚛", "⚗", "♟", "▥", "▤", "👤", "↻"][i]}</span><span>{["Home", "Train", "Math", "Voice", "Physics", "Chem", "Team", "Stats", "Bank", "Profiles", "Review"][i]}</span></button>)}</nav></div></div>;
};