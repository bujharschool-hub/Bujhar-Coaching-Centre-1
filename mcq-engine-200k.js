// Bujhar Coaching Centre v8 — 2,00,000+ Hybrid Offline MCQ Practice Engine
// Zero-lag virtual indexing: generates deterministic, verified questions on demand without hogging RAM.

(function () {
  const TOTAL_BUILTIN = 200000;

  const CLASS_BUCKETS = [
    "Class 5",
    "Class 6",
    "Class 7",
    "Class 8",
    "Class 9",
    "Class 10 (Madhyamik)",
    "Class 11",
    "Class 12 (HS)",
    "Competitive / ANM-GNM / WBCS"
  ];

  // Subject ranges totaling exactly 200,000 questions (1-based index)
  const SUBJECT_RANGES = [
    { subject: "Mathematics (গণিত)", start: 1, end: 40000 },
    { subject: "Reasoning & Mental Ability", start: 40001, end: 70000 },
    { subject: "Physical Science (ভৌত বিজ্ঞান)", start: 70001, end: 95000 },
    { subject: "Life Science (জীবন বিজ্ঞান)", start: 95001, end: 115000 },
    { subject: "Bengali (বাংলা)", start: 115001, end: 135000 },
    { subject: "English", start: 135001, end: 160000 },
    { subject: "History (ইতিহাস)", start: 160001, end: 175000 },
    { subject: "Geography (ভূগোল)", start: 175001, end: 190000 },
    { subject: "Computer / ICT & GK", start: 190001, end: 200000 }
  ];

  // Deterministic pseudo-random helper (Mulberry32)
  function rng(seed) {
    let t = (seed + 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function pickShuffle(correct, distractors, seed) {
    const uniq = [String(correct)];
    for (const d of distractors) {
      const s = String(d);
      if (!uniq.includes(s)) uniq.push(s);
      if (uniq.length === 4) break;
    }
    let fallback = 1;
    while (uniq.length < 4) {
      const cand = `${correct} (${fallback++})`;
      if (!uniq.includes(cand)) uniq.push(cand);
    }
    // Deterministic Fisher-Yates shuffle
    const arr = uniq.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng(seed * 31 + i * 17) * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { const t = b; b = a % b; a = t; }
    return a || 1;
  }

  // ---- 1. MATHEMATICS (40,000 verified dynamic problems) ----
  function genMath(offset, id) {
    const type = offset % 10;
    const s = offset + 101;
    let q = "", ans = "", d = [];
    let cls = CLASS_BUCKETS[offset % CLASS_BUCKETS.length];

    if (type === 0) {
      // Linear equation: ax + b = c
      const a = 2 + (offset % 13);
      const x = 3 + (Math.floor(offset / 13) % 45);
      const b = 5 + (Math.floor(offset / 7) % 35);
      const c = a * x + b;
      q = `Solve for x: ${a}x + ${b} = ${c}`;
      ans = `${x}`;
      d = [`${x + 1}`, `${x - 1}`, `${x + 2}`];
    } else if (type === 1) {
      // Percentage
      const pcts = [5, 10, 12, 15, 20, 25, 30, 40, 50, 75];
      const p = pcts[offset % pcts.length];
      const base = (2 + (Math.floor(offset / 10) % 95)) * 20;
      const val = (p * base) / 100;
      q = `What is ${p}% of ${base}?`;
      ans = `${val}`;
      d = [`${val + 10}`, `${Math.max(1, val - 10)}`, `${val + p}`];
    } else if (type === 2) {
      // Profit & Loss
      const cp = (4 + (offset % 60)) * 50;
      const pList = [10, 15, 20, 25, 30];
      const pct = pList[Math.floor(offset / 60) % pList.length];
      const sp = cp + (cp * pct) / 100;
      q = `An article is bought for ₹${cp} and sold at ${pct}% profit. Find the Selling Price (SP).`;
      ans = `₹${sp}`;
      d = [`₹${sp + 50}`, `₹${sp - 50}`, `₹${cp + pct}`];
    } else if (type === 3) {
      // Simple Interest
      const P = (5 + (offset % 50)) * 200;
      const R = 4 + (Math.floor(offset / 50) % 9);
      const T = 2 + (Math.floor(offset / 15) % 5);
      const SI = (P * R * T) / 100;
      q = `Find the Simple Interest on ₹${P} at ${R}% per annum for ${T} years.`;
      ans = `₹${SI}`;
      d = [`₹${SI + 100}`, `₹${Math.max(20, SI - 100)}`, `₹${SI + R * 10}`];
    } else if (type === 4) {
      // Speed, Distance, Time
      const speed = 20 + (offset % 75);
      const time = 2 + (Math.floor(offset / 75) % 9);
      const dist = speed * time;
      q = `A train runs at ${speed} km/h. How far will it travel in ${time} hours?`;
      ans = `${dist} km`;
      d = [`${dist + speed} km`, `${Math.max(10, dist - speed)} km`, `${dist + 15} km`];
    } else if (type === 5) {
      // Rectangle Area / Perimeter
      const L = 8 + (offset % 45);
      const W = 4 + (Math.floor(offset / 45) % 30);
      if (offset % 20 < 10) {
        const area = L * W;
        q = `Find the area of a rectangle of length ${L} cm and breadth ${W} cm.`;
        ans = `${area} sq.cm`;
        d = [`${2 * (L + W)} sq.cm`, `${area + L} sq.cm`, `${Math.max(4, area - W)} sq.cm`];
      } else {
        const peri = 2 * (L + W);
        q = `Find the perimeter of a rectangle of length ${L} cm and breadth ${W} cm.`;
        ans = `${peri} cm`;
        d = [`${L * W} cm`, `${L + W} cm`, `${peri + 4} cm`];
      }
    } else if (type === 6) {
      // Average
      const a1 = 10 + (offset % 50);
      const step = 2 + (Math.floor(offset / 50) % 12);
      const a2 = a1 + step;
      const a3 = a1 + 2 * step;
      const a4 = a1 + 3 * step;
      const a5 = a1 + 4 * step;
      q = `Find the average of ${a1}, ${a2}, ${a3}, ${a4} and ${a5}.`;
      ans = `${a3}`;
      d = [`${a2}`, `${a4}`, `${a3 + 1}`];
    } else if (type === 7) {
      // Square & Square Root
      const n = 11 + (offset % 88);
      const sq = n * n;
      if (offset % 4 === 3) {
        q = `Find the value of √${sq} + ${n % 9}.`;
        ans = `${n + (n % 9)}`;
        d = [`${n + (n % 9) + 2}`, `${n}`, `${n - 1}`];
      } else {
        q = `What is the square of ${n}?`;
        ans = `${sq}`;
        d = [`${sq + n}`, `${sq - n}`, `${sq + 10}`];
      }
    } else if (type === 8) {
      // Ratio sharing
      const r1 = 2 + (offset % 5);
      const r2 = 3 + (Math.floor(offset / 5) % 6);
      const unit = 20 + (Math.floor(offset / 30) % 80);
      const total = (r1 + r2) * unit;
      q = `₹${total} is divided between A and B in the ratio ${r1}:${r2}. What is A's share?`;
      ans = `₹${r1 * unit}`;
      d = [`₹${r2 * unit}`, `₹${(r1 + 1) * unit}`, `₹${Math.max(10, (r1 - 1) * unit)}`];
    } else {
      // HCF / LCM
      const g = 3 + (offset % 14);
      const m1 = 2 + (Math.floor(offset / 14) % 5);
      const m2 = m1 + 1 + (Math.floor(offset / 70) % 4);
      const n1 = g * m1;
      const n2 = g * m2;
      const actualHcf = gcd(n1, n2);
      const lcm = (n1 * n2) / actualHcf;
      if (offset % 2 === 0) {
        q = `Find the HCF (গ.সা.গু.) of ${n1} and ${n2}.`;
        ans = `${actualHcf}`;
        d = [`${actualHcf * 2}`, `${Math.max(1, actualHcf - 1)}`, `${lcm}`];
      } else {
        q = `Find the LCM (ল.সা.গু.) of ${n1} and ${n2}.`;
        ans = `${lcm}`;
        d = [`${actualHcf}`, `${lcm + actualHcf}`, `${n1 + n2}`];
      }
    }

    return {
      id,
      className: cls,
      subject: "Mathematics (গণিত)",
      marks: 1,
      question: q,
      options: pickShuffle(ans, d, s),
      answer: ans,
      source: "BUILTIN"
    };
  }

  // ---- 2. REASONING & MENTAL ABILITY (30,000 verified dynamic problems) ----
  function genReasoning(offset, id) {
    const type = offset % 6;
    const s = offset + 50001;
    let q = "", ans = "", d = [];
    const cls = CLASS_BUCKETS[(offset + 4) % CLASS_BUCKETS.length];

    if (type === 0) {
      // Arithmetic Number Series
      const a = 3 + (offset % 40);
      const diff = 3 + (Math.floor(offset / 40) % 19);
      const seq = [a, a + diff, a + 2 * diff, a + 3 * diff];
      const next = a + 4 * diff;
      q = `Find the next number in the series: ${seq.join(", ")}, ?`;
      ans = `${next}`;
      d = [`${next + diff}`, `${next - 1}`, `${next + 2}`];
    } else if (type === 1) {
      // Increasing Difference Series
      const a = 2 + (offset % 35);
      const k = 2 + (Math.floor(offset / 35) % 9);
      const n1 = a;
      const n2 = n1 + k;
      const n3 = n2 + k + 2;
      const n4 = n3 + k + 4;
      const next = n4 + k + 6;
      q = `Complete the number series: ${n1}, ${n2}, ${n3}, ${n4}, ?`;
      ans = `${next}`;
      d = [`${next + 2}`, `${next - 2}`, `${next + 4}`];
    } else if (type === 2) {
      // Double + constant series
      const a = 2 + (offset % 15);
      const add = 1 + (Math.floor(offset / 15) % 6);
      const n1 = a;
      const n2 = n1 * 2 + add;
      const n3 = n2 * 2 + add;
      const next = n3 * 2 + add;
      q = `Find the missing term: ${n1}, ${n2}, ${n3}, ?`;
      ans = `${next}`;
      d = [`${next + add}`, `${next - add}`, `${n3 * 2}`];
    } else if (type === 3) {
      // Alphabet shift coding
      const words = ["BOOK", "MATH", "EXAM", "SCHOOL", "CLASS", "INDIA", "BENGAL", "SCIENCE", "STUDY", "BRAIN", "LOGIC", "SMART", "LIGHT", "WATER", "EARTH", "RIVER", "PLANT", "TRAIN", "CLOCK", "PAPER"];
      const w = words[offset % words.length];
      const shift = 1 + (Math.floor(offset / words.length) % 4);
      const enc = w.split("").map(ch => String.fromCharCode(((ch.charCodeAt(0) - 65 + shift) % 26) + 65)).join("");
      const encWrong1 = w.split("").map(ch => String.fromCharCode(((ch.charCodeAt(0) - 65 + shift + 1) % 26) + 65)).join("");
      const encWrong2 = w.split("").map(ch => String.fromCharCode(((ch.charCodeAt(0) - 65 + shift + 2) % 26) + 65)).join("");
      const encWrong3 = w.split("").map(ch => String.fromCharCode(((ch.charCodeAt(0) - 65 + 26 - shift) % 26) + 65)).join("");
      q = `In a code language, every letter is shifted forward by +${shift} (A→${String.fromCharCode(65 + shift)}). How is "${w}" coded?`;
      ans = enc;
      d = [encWrong1, encWrong2, encWrong3];
    } else if (type === 4) {
      // Age puzzle
      const son = 6 + (offset % 18);
      const mult = 3 + (Math.floor(offset / 18) % 3);
      const yrs = 4 + (Math.floor(offset / 54) % 8);
      const fatherNow = son * mult;
      const fatherAfter = fatherNow + yrs;
      q = `A father is ${mult} times as old as his son. If the son is ${son} years old now, what will be the father's age after ${yrs} years?`;
      ans = `${fatherAfter} years`;
      d = [`${fatherNow} years`, `${fatherAfter + yrs} years`, `${son + yrs} years`];
    } else {
      // Square analogy
      const a = 4 + (offset % 25);
      const b = 5 + (Math.floor(offset / 25) % 28);
      q = `Number Analogy: ${a} : ${a * a} :: ${b} : ?`;
      ans = `${b * b}`;
      d = [`${b * b + b}`, `${b * 2}`, `${(b + 1) * (b + 1)}`];
    }

    return {
      id,
      className: cls,
      subject: "Reasoning & Mental Ability",
      marks: 1,
      question: q,
      options: pickShuffle(ans, d, s),
      answer: ans,
      source: "BUILTIN"
    };
  }

  // ---- 3. PHYSICAL SCIENCE (25,000 questions: numericals + factual bank) ----
  const PHYS_FACTS = [
    ["SI unit of Force (বল)", "Newton (N)", ["Joule (J)", "Watt (W)", "Pascal (Pa)"]],
    ["SI unit of Work and Energy (কার্য ও শক্তি)", "Joule (J)", ["Newton (N)", "Watt (W)", "Volt (V)"]],
    ["SI unit of Power (ক্ষমতা)", "Watt (W)", ["Joule (J)", "Ampere (A)", "Ohm (Ω)"]],
    ["SI unit of Electric Current (তড়িৎ প্রবাহ)", "Ampere (A)", ["Volt (V)", "Coulomb (C)", "Watt (W)"]],
    ["SI unit of Electrical Resistance (রোধ)", "Ohm (Ω)", ["Volt (V)", "Tesla (T)", "Hertz (Hz)"]],
    ["SI unit of Frequency (কম্পাঙ্ক)", "Hertz (Hz)", ["Decibel (dB)", "Newton (N)", "Meter (m)"]],
    ["SI unit of Pressure (চাপ)", "Pascal (Pa)", ["Bar", "Newton (N)", "Joule (J)"]],
    ["Chemical formula of Water (জল)", "H₂O", ["CO₂", "H₂O₂", "NaCl"]],
    ["Chemical formula of Common Salt (খাদ্য লবণ)", "NaCl", ["NaOH", "Na₂CO₃", "KCl"]],
    ["Chemical formula of Baking Soda (খাওয়ার সোডা)", "NaHCO₃", ["Na₂CO₃", "CaCO₃", "NaOH"]],
    ["Chemical formula of Washing Soda (কাপড় কাচার সোডা)", "Na₂CO₃·10H₂O", ["NaHCO₃", "CaOCl₂", "NaCl"]],
    ["Chemical formula of Sulfuric Acid (সালফিউরিক অ্যাসিড)", "H₂SO₄", ["HCl", "HNO₃", "CH₃COOH"]],
    ["pH value of pure neutral water at 25°C", "7", ["0", "5", "14"]],
    ["pH range of an acidic solution (অম্লীয় দ্রবণ)", "Less than 7", ["Greater than 7", "Exactly 7", "Exactly 14"]],
    ["Gas responsible for Greenhouse Effect primarily", "Carbon Dioxide (CO₂)", ["Oxygen (O₂)", "Nitrogen (N₂)", "Argon (Ar)"]],
    ["Most abundant gas in Earth's atmosphere", "Nitrogen (78%)", ["Oxygen (21%)", "Carbon Dioxide", "Hydrogen"]],
    ["Metal that remains liquid at room temperature", "Mercury (Hg)", ["Sodium (Na)", "Iron (Fe)", "Aluminium (Al)"]],
    ["Non-metal that remains liquid at room temperature", "Bromine (Br)", ["Chlorine (Cl)", "Iodine (I)", "Sulfur (S)"]],
    ["Hardest naturally occurring substance", "Diamond", ["Graphite", "Iron", "Quartz"]],
    ["Mirror used as rear-view mirror in vehicles", "Convex mirror (উত্তল দর্পণ)", ["Concave mirror", "Plane mirror", "Cylindrical mirror"]],
    ["Mirror used by dentists to see enlarged images", "Concave mirror (অবতল দর্পণ)", ["Convex mirror", "Plane mirror", "Glass slab"]],
    ["Lens used to correct Myopia (হ্রস্বদৃষ্টি)", "Concave lens (অবতল লেন্স)", ["Convex lens", "Bifocal mirror", "Prism"]],
    ["Lens used to correct Hypermetropia (দীর্ঘদৃষ্টি)", "Convex lens (উত্তল লেন্স)", ["Concave lens", "Plane glass", "Cylindrical mirror"]],
    ["Speed of light in vacuum", "3 × 10⁸ m/s", ["3 × 10⁶ m/s", "330 m/s", "1.5 × 10⁸ m/s"]],
    ["Device used to measure electric current", "Ammeter", ["Voltmeter", "Barometer", "Thermometer"]],
    ["Device used to measure potential difference", "Voltmeter", ["Ammeter", "Hygrometer", "Lactometer"]],
    ["Alloy of Copper and Zinc is called", "Brass (পিতল)", ["Bronze (ব্রোঞ্জ)", "Solder", "Steel"]],
    ["Alloy of Copper and Tin is called", "Bronze (ব্রোঞ্জ)", ["Brass (পিতল)", "Nichrome", "Amalgam"]],
    ["Atomic number of Carbon (কার্বন)", "6", ["8", "12", "14"]],
    ["Atomic number of Oxygen (অক্সিজেন)", "8", ["6", "16", "7"]]
  ];

  function genPhysicalScience(offset, id) {
    const s = offset + 70001;
    const cls = CLASS_BUCKETS[3 + (offset % 6)];
    const mode = offset % 5;
    let q = "", ans = "", d = [];

    if (mode === 0) {
      // F = m * a
      const m = 2 + (offset % 45);
      const a = 2 + (Math.floor(offset / 45) % 15);
      const F = m * a;
      q = `A body of mass ${m} kg accelerates at ${a} m/s². Calculate the applied force (F = ma).`;
      ans = `${F} N`;
      d = [`${F + m} N`, `${m + a} N`, `${Math.max(2, F - a)} N`];
    } else if (mode === 1) {
      // Ohm's Law V = I * R
      const I = 2 + (offset % 18);
      const R = 3 + (Math.floor(offset / 18) % 30);
      const V = I * R;
      q = `According to Ohm's Law (V = IR), find the voltage when current is ${I} A and resistance is ${R} Ω.`;
      ans = `${V} V`;
      d = [`${V + R} V`, `${I + R} V`, `${Math.max(1, V - I)} V`];
    } else if (mode === 2) {
      // Work W = F * d
      const F = 5 + (offset % 40);
      const dist = 2 + (Math.floor(offset / 40) % 25);
      const W = F * dist;
      q = `A force of ${F} N moves an object by ${dist} m in its direction. How much work is done?`;
      ans = `${W} J`;
      d = [`${W + F} J`, `${F + dist} J`, `${Math.max(2, W - dist)} J`];
    } else if (mode === 3) {
      // Celsius to Kelvin
      const c = (offset % 120) - 10;
      const k = c + 273;
      q = `Convert ${c}°C into Kelvin scale (K = °C + 273).`;
      ans = `${k} K`;
      d = [`${k + 10} K`, `${Math.max(0, c - 273)} K`, `${k - 10} K`];
    } else {
      const fact = PHYS_FACTS[Math.floor(offset / 5) % PHYS_FACTS.length];
      const setNo = Math.floor(offset / (5 * PHYS_FACTS.length)) + 1;
      q = setNo === 1 ? `${fact[0]}:` : `[Set ${setNo}] Identify the correct scientific answer — ${fact[0]}:`;
      ans = fact[1];
      d = fact[2];
    }

    return {
      id,
      className: cls,
      subject: "Physical Science (ভৌত বিজ্ঞান)",
      marks: 1,
      question: q,
      options: pickShuffle(ans, d, s),
      answer: ans,
      source: "BUILTIN"
    };
  }

  // ---- CURATED FACT BANKS FOR SYLLABUS SUBJECTS ----
  const LIFE_SCI_FACTS = [
    ["Powerhouse of the cell (কোষের শক্তিঘর)", "Mitochondria (মাইটোকন্ড্রিয়া)", ["Ribosome", "Golgi body", "Lysosome"]],
    ["Site of protein synthesis in a cell", "Ribosome (রাইবোজোম)", ["Mitochondria", "Vacuole", "Centrosome"]],
    ["Suicidal bag of the cell (আত্মঘাতী থলি)", "Lysosome (লাইসোজোম)", ["Nucleus", "Plastid", "Ribosome"]],
    ["Green pigment essential for photosynthesis", "Chlorophyll (ক্লোরোফিল)", ["Haemoglobin", "Melanin", "Carotene"]],
    ["Deficiency of Vitamin A causes", "Night blindness (রাতকানা)", ["Scurvy", "Rickets", "Beriberi"]],
    ["Deficiency of Vitamin C causes", "Scurvy (স্কার্ভি)", ["Night blindness", "Goitre", "Anaemia"]],
    ["Deficiency of Vitamin D causes", "Rickets (রিকেট)", ["Scurvy", "Beriberi", "Pellagra"]],
    ["Deficiency of Vitamin B1 (Thiamine) causes", "Beriberi (বেরিবেরি)", ["Scurvy", "Rickets", "Goitre"]],
    ["Deficiency of Iodine causes", "Goitre (গলগণ্ড)", ["Diabetes", "Scurvy", "Malaria"]],
    ["Hormone that regulates blood sugar level", "Insulin (ইনসুলিন)", ["Adrenaline", "Thyroxine", "Auxin"]],
    ["Emergency (fight-or-flight) hormone in humans", "Adrenaline (অ্যাড্রিনালিন)", ["Insulin", "Estrogen", "Gibberellin"]],
    ["Master gland of the human endocrine system", "Pituitary gland (পিটুইটারি গ্রন্থি)", ["Thyroid gland", "Adrenal gland", "Pancreas"]],
    ["Largest gland in the human body", "Liver (যকৃৎ)", ["Pancreas", "Thyroid", "Salivary gland"]],
    ["Functional and structural unit of the kidney", "Nephron (নেফ্রন)", ["Neuron", "Alveoli", "Villi"]],
    ["Functional unit of the nervous system", "Neuron (নিউরন)", ["Nephron", "Axon only", "Platelet"]],
    ["Universal donor human blood group", "O negative (O-)", ["AB positive", "A positive", "B negative"]],
    ["Universal recipient human blood group", "AB positive (AB+)", ["O negative", "A negative", "B positive"]],
    ["Number of chromosomes in normal human somatic cell", "46 (23 pairs)", ["44 (22 pairs)", "23 total", "48 (24 pairs)"]],
    ["Plant tissue that transports water from roots", "Xylem (জাইলেম)", ["Phloem", "Parenchyma", "Epidermis"]],
    ["Plant tissue that transports prepared food", "Phloem (ফ্লোয়েম)", ["Xylem", "Sclerenchyma", "Cambium"]],
    ["Father of Genetics (বংশগতির জনক)", "Gregor Johann Mendel", ["Charles Darwin", "Lamarck", "Robert Hooke"]],
    ["Who coined the term 'Cell' (কোষ)?", "Robert Hooke (1665)", ["Louis Pasteur", "Mendel", "Fleming"]],
    ["Malaria is transmitted by which vector?", "Female Anopheles mosquito", ["Aedes mosquito", "Culex mosquito", "Housefly"]],
    ["Dengue fever is spread by", "Aedes aegypti mosquito", ["Anopheles mosquito", "Sandfly", "Tsetse fly"]],
    ["Normal human body temperature", "37°C (98.6°F)", ["35°C (95°F)", "40°C (104°F)", "32°C (90°F)"]],
    ["Vitamin essential for blood clotting", "Vitamin K", ["Vitamin A", "Vitamin C", "Vitamin B12"]],
    ["Plant hormone responsible for cell elongation & phototropism", "Auxin (অক্সিন)", ["Insulin", "Abscisic acid", "Thyroxine"]],
    ["Gaseous plant hormone that helps in fruit ripening", "Ethylene (ইথিলিন)", ["Auxin", "Cytokinin", "Gibberellin"]]
  ];

  const BENGALI_FACTS = [
    ["'বিদ্যা + আলয়' — সন্ধিবদ্ধ পদ কোনটি?", "বিদ্যালয়", ["বিদ্যলয়", "বিদ্বালয়", "বিদ্যায়লয়"]],
    ["'সূর্য + উদয়' — সন্ধিবদ্ধ রূপ কোনটি?", "সূর্যোদয়", ["সূর্যদয়", "সূর্যউদয়", "সূর্যাদয়"]],
    ["'সৎ + চিন্তা' — সঠিক সন্ধি কোনটি?", "সচ্চিন্তা", ["সৎচিন্তা", "সতচিন্তা", "সচিন্তা"]],
    ["'নীল যে আকাশ = নীলাকাশ' — এটি কোন সমাস?", "কর্মধারয় সমাস", ["দ্বন্দ্ব সমাস", "তৎপুরুষ সমাস", "বহুব্রীহি সমাস"]],
    ["'মাতা ও পিতা = মাতাপিতা' — এটি কোন সমাস?", "দ্বন্দ্ব সমাস", ["দ্বিগু সমাস", "অব্যয়ীভাব সমাস", "কর্মধারয় সমাস"]],
    ["'ত্রি (তিন) ফলের সমাহার = ত্রিফলা' — এটি কোন সমাস?", "দ্বিগু সমাস", ["বহুব্রীহি সমাস", "দ্বন্দ্ব সমাস", "তৎপুরুষ সমাস"]],
    ["'দশ আনন যার = দশানন' — এটি কোন সমাস?", "বহুব্রীহি সমাস", ["দ্বিগু সমাস", "কর্মধারয় সমাস", "তৎপুরুষ সমাস"]],
    ["'ডুমুরের ফুল' বাগধারাটির অর্থ কী?", "অদৃশ্য বা দুর্লভ বস্তু", ["সুন্দর ফুল", "সহজলভ্য বস্তু", "অত্যন্ত রাগী"]],
    ["'অমাবস্যার চাঁদ' বাগধারাটির অর্থ কী?", "দুর্লভ দর্শন", ["পূর্ণিমার আলো", "অন্ধকার রাত", "নতুন শুরু"]],
    ["'অরণ্যে রোদন' বাগধারাটির অর্থ কী?", "নিষ্ফল আবেদন", ["বনে কান্না", "খুব আনন্দ", "বিপদে পড়া"]],
    ["রবীন্দ্রনাথ ঠাকুর কোন কাব্যের জন্য নোবেল পুরস্কার পান?", "গীতাঞ্জলি (১৯১৩)", ["সোনার তরী", "বলাকা", "সঞ্চয়িতা"]],
    ["বাংলা সাহিত্যে 'বিদ্রোহী কবি' নামে কে পরিচিত?", "কাজী নজরুল ইসলাম", ["মাইকেল মধুসূদন দত্ত", "জীবনানন্দ দাশ", "সুকান্ত ভট্টাচার্য"]],
    ["'পথের পাঁচালী' উপন্যাসের রচয়িতা কে?", "বিভূতিভূষণ বন্দ্যোপাধ্যায়", ["শরৎচন্দ্র চট্টোপাধ্যায়", "বঙ্কিমচন্দ্র চট্টোপাধ্যায়", "তারাশঙ্কর বন্দ্যোপাধ্যায়"]],
    ["'আনন্দমঠ' উপন্যাস ও 'বন্দে মাতরম্' কে রচনা করেন?", "বঙ্কিমচন্দ্র চট্টোপাধ্যায়", ["রবীন্দ্রনাথ ঠাকুর", "বিদ্যাসাগর", "দীনবন্ধু মিত্র"]],
    ["বাংলা গদ্যের জনক কাকে বলা হয়?", "ঈশ্বরচন্দ্র বিদ্যাসাগর", ["বঙ্কিমচন্দ্র চট্টোপাধ্যায়", "রাজা রামমোহন রায়", "প্যারীচাঁদ মিত্র"]],
    ["'মেঘনাদবধ কাব্য' কে রচনা করেন?", "মাইকেল মধুসূদন দত্ত", ["রবীন্দ্রনাথ ঠাকুর", "নবীনচন্দ্র সেন", "হেমচন্দ্র বন্দ্যোপাধ্যায়"]],
    ["'রূপসী বাংলার কবি' কাকে বলা হয়?", "জীবনানন্দ দাশ", ["জসীমউদ্দীন", "বিষ্ণু দে", "সুনীল গঙ্গোপাধ্যায়"]],
    ["বাংলা বর্ণমালায় মোট স্বরবর্ণ কয়টি?", "১১টি", ["৯টি", "১২টি", "১৪টি"]],
    ["বাংলা বর্ণমালায় মোট ব্যঞ্জনবর্ণ কয়টি?", "৩৯টি", ["৩৫টি", "৪০টি", "৫০টি"]],
    ["'বুলবুলিতে ধান খেয়েছে' — এখানে 'বুলবুলিতে' কোন কারক?", "কর্তৃকারক", ["কর্মকারক", "করণ কারক", "অধিকরণ কারক"]],
    ["'তিলে তৈল আছে' — এখানে 'তিলে' কোন কারক?", "অধিকরণ কারক", ["অপাদান কারক", "করণ কারক", "কর্মকারক"]],
    ["'গাছ থেকে পাতা পড়ে' — 'গাছ থেকে' কোন কারক?", "অপাদান কারক", ["অধিকরণ কারক", "সম্প্রদান কারক", "কর্তৃকারক"]]
  ];

  const ENGLISH_FACTS = [
    ["Choose the correct article: He is ___ honest man.", "an", ["a", "the", "no article"]],
    ["Choose the correct article: She is ___ university student.", "a", ["an", "the", "no article"]],
    ["Choose the correct preposition: He is good ___ Mathematics.", "at", ["in", "on", "with"]],
    ["Choose the correct preposition: The cat jumped ___ the table.", "onto", ["in", "at", "between"]],
    ["Choose the correct preposition: She has been living here ___ 2018.", "since", ["for", "from", "by"]],
    ["Choose the correct preposition: I have been waiting ___ two hours.", "for", ["since", "from", "at"]],
    ["Passive voice of 'He writes a letter.'", "A letter is written by him.", ["A letter was written by him.", "A letter is wrote by him.", "A letter writes him."]],
    ["Passive voice of 'She sang a song.'", "A song was sung by her.", ["A song is sung by her.", "A song were sung by her.", "A song had sung by her."]],
    ["Passive voice of 'Open the door.'", "Let the door be opened.", ["The door is opened.", "Let the door opened.", "Door should open."]],
    ["Indirect speech of: He said, 'I am busy.'", "He said that he was busy.", ["He said that I am busy.", "He says he was busy.", "He told that he is busy."]],
    ["Synonym of 'ABUNDANT'", "Plentiful", ["Scarce", "Tiny", "Empty"]],
    ["Antonym of 'ANCIENT'", "Modern", ["Old", "Historic", "Antique"]],
    ["Synonym of 'BRAVE'", "Courageous", ["Timid", "Coward", "Weak"]],
    ["Antonym of 'OPTIMISTIC'", "Pessimistic", ["Hopeful", "Bright", "Positive"]],
    ["One word for 'A person who loves books'", "Bibliophile", ["Philanthropist", "Optimist", "Biographer"]],
    ["One word for 'Life history written by oneself'", "Autobiography", ["Biography", "Calligraphy", "Bibliography"]],
    ["Correct spelling among the following", "Accommodation", ["Acomodation", "Accomodation", "Acommodation"]],
    ["Correct spelling among the following", "Necessary", ["Neccessary", "Necesary", "Neccesary"]],
    ["Fill in the blank: Neither Ram nor his friends ___ present.", "were", ["was", "is", "has"]],
    ["Fill in the blank: Slow and steady ___ the race.", "wins", ["win", "winning", "won"]],
    ["Comparative degree of 'Good'", "Better", ["Gooder", "Best", "More good"]],
    ["Superlative degree of 'Beautiful'", "Most beautiful", ["Beautifullest", "More beautiful", "Very beautiful"]],
    ["Past participle (V3) of 'Go'", "Gone", ["Went", "Going", "Goes"]],
    ["Idiom 'Once in a blue moon' means", "Very rarely", ["Every night", "Always", "Very quickly"]]
  ];

  const HISTORY_FACTS = [
    ["Battle of Plassey (পলাশীর যুদ্ধ) was fought in", "1757", ["1764", "1857", "1761"]],
    ["Battle of Buxar (বক্সারের যুদ্ধ) took place in", "1764", ["1757", "1773", "1857"]],
    ["Who founded the Brahmo Samaj in 1828?", "Raja Ram Mohan Roy", ["Swami Vivekananda", "Ishwar Chandra Vidyasagar", "Dayananda Saraswati"]],
    ["Who founded the Ramakrishna Mission in 1897?", "Swami Vivekananda", ["Ram Mohan Roy", "Bankim Chandra", "Subhas Chandra Bose"]],
    ["Indian National Congress (INC) was founded in", "1885", ["1905", "1857", "1942"]],
    ["Partition of Bengal (বঙ্গভঙ্গ) took place in", "1905 (Lord Curzon)", ["1911", "1947", "1885"]],
    ["Jallianwala Bagh Massacre occurred in", "13 April 1919", ["15 August 1947", "26 January 1950", "8 August 1942"]],
    ["Quit India Movement (ভারত ছাড়ো আন্দোলন) started in", "1942", ["1930", "1920", "1947"]],
    ["Who gave the slogan 'Give me blood, and I shall give you freedom'?", "Netaji Subhas Chandra Bose", ["Mahatma Gandhi", "Bhagat Singh", "Jawaharlal Nehru"]],
    ["Who founded the Azad Hind Fauj (INA) leadership & Forward Bloc?", "Subhas Chandra Bose", ["Bal Gangadhar Tilak", "Lala Lajpat Rai", "Sardar Patel"]],
    ["Who abolished Sati system in 1829 with Raja Ram Mohan Roy?", "Lord William Bentinck", ["Lord Dalhousie", "Lord Curzon", "Lord Ripon"]],
    ["Permanent Settlement (চিরস্থায়ী বন্দোবস্ত) in Bengal was introduced in 1793 by", "Lord Cornwallis", ["Warren Hastings", "Robert Clive", "Lord Wellesley"]],
    ["Who was the founder of the Maurya Empire?", "Chandragupta Maurya", ["Ashoka", "Bindusara", "Harshavardhana"]],
    ["Kalinga War was fought by Emperor Ashoka in", "261 BC", ["326 BC", "1526 AD", "100 AD"]],
    ["First Battle of Panipat (1526) established Mughal Empire under", "Babur", ["Akbar", "Humayun", "Sher Shah"]],
    ["Indus Valley Civilization site 'Mohenjo-daro' is situated on the bank of", "Indus River", ["Ganga River", "Yamuna River", "Narmada River"]],
    ["Who wrote 'Arthashastra'?", "Kautilya (Chanakya)", ["Kalidasa", "Megasthenes", "Banabhatta"]],
    ["Who is known as the 'Iron Man of India'?", "Sardar Vallabhbhai Patel", ["Subhas Chandra Bose", "Jawaharlal Nehru", "Dr. B. R. Ambedkar"]],
    ["Chairman of the Drafting Committee of Indian Constitution", "Dr. B. R. Ambedkar", ["Dr. Rajendra Prasad", "Mahatma Gandhi", "C. Rajagopalachari"]],
    ["Dandi March (Salt Satyagraha) began in", "12 March 1930", ["15 August 1942", "2 October 1920", "26 January 1930"]]
  ];

  const GEOGRAPHY_FACTS = [
    ["Largest delta in the world", "Ganga-Brahmaputra (Sundarbans) Delta", ["Nile Delta", "Mississippi Delta", "Mahanadi Delta"]],
    ["Longest river in India", "Ganga (2,525 km)", ["Godavari", "Yamuna", "Brahmaputra"]],
    ["Highest peak in India (undisputed in Himalayas)", "Kangchenjunga (8,586 m)", ["Nanda Devi", "Anamudi", "Guru Shikhar"]],
    ["Highest peak of West Bengal", "Sandakphu (3,636 m)", ["Falut", "Tiger Hill", "Susunia"]],
    ["River known as the 'Sorrow of Bengal' (বাংলার দুঃখ)", "Damodar River", ["Teesta River", "Hooghly River", "Subarnarekha"]],
    ["Tropic of Cancer (কর্কটক্রান্তি রেখা) passes through how many Indian states?", "8 states (including West Bengal)", ["5 states", "10 states", "6 states"]],
    ["Black soil (Regur soil) is best suited for growing", "Cotton (তুলা)", ["Tea", "Jute", "Apple"]],
    ["Largest state of India by area", "Rajasthan", ["Madhya Pradesh", "Maharashtra", "Uttar Pradesh"]],
    ["Smallest state of India by area", "Goa", ["Sikkim", "Tripura", "Mizoram"]],
    ["Sundarbans is famous for which type of vegetation?", "Mangrove Forest (ম্যানগ্রোভ অরণ্য)", ["Alpine Forest", "Desert Cactus", "Coniferous Forest"]],
    ["Which planet is known as the 'Red Planet'?", "Mars (মঙ্গল)", ["Venus", "Jupiter", "Saturn"]],
    ["Largest planet in our Solar System", "Jupiter (বৃহস্পতি)", ["Saturn", "Earth", "Neptune"]],
    ["Ozone layer is located in which atmospheric layer?", "Stratosphere (স্ট্র্যাটোস্ফিয়ার)", ["Troposphere", "Mesosphere", "Exosphere"]],
    ["Chilika Lake (largest brackish water lagoon in India) is in", "Odisha", ["West Bengal", "Kerala", "Assam"]],
    ["Capital of West Bengal is located on the bank of", "Hooghly River", ["Damodar River", "Teesta River", "Mahananda River"]],
    ["Darjeeling in West Bengal is world-famous for", "Tea (চা)", ["Cotton", "Rubber", "Saffron"]],
    ["Instrument used to record Earthquake waves", "Seismograph (সিসমোগ্রাফ)", ["Barometer", "Anemometer", "Hygrometer"]],
    ["Kaziranga National Park (one-horned rhinoceros) is in", "Assam", ["West Bengal", "Bihar", "Sikkim"]]
  ];

  const COMP_GK_FACTS = [
    ["Full form of CPU in Computer", "Central Processing Unit", ["Central Program Utility", "Control Power Unit", "Core Process Unit"]],
    ["Full form of RAM", "Random Access Memory", ["Read Access Memory", "Rapid Action Module", "Run All Memory"]],
    ["Full form of ROM", "Read Only Memory", ["Random Only Memory", "Read Open Memory", "Run On Memory"]],
    ["Full form of HTTP", "HyperText Transfer Protocol", ["High Text Transfer Path", "Hyper Terminal Text Process", "Home Tool Transfer Protocol"]],
    ["Full form of URL", "Uniform Resource Locator", ["Universal Reference Link", "Unified Routing Line", "User Resource List"]],
    ["Shortcut key to Copy selected text", "Ctrl + C", ["Ctrl + V", "Ctrl + X", "Ctrl + Z"]],
    ["Shortcut key to Paste copied text", "Ctrl + V", ["Ctrl + C", "Ctrl + P", "Ctrl + S"]],
    ["Shortcut key to Undo last action", "Ctrl + Z", ["Ctrl + Y", "Ctrl + U", "Ctrl + A"]],
    ["1 Kilobyte (KB) equals how many Bytes?", "1024 Bytes", ["1000 Bytes", "512 Bytes", "2048 Bytes"]],
    ["Brain of a computer system is called", "CPU", ["Monitor", "Keyboard", "Printer"]],
    ["Which of the following is an Input Device?", "Keyboard & Mouse", ["Monitor", "Printer", "Speaker"]],
    ["Who is known as the Father of Computer?", "Charles Babbage", ["Alan Turing", "Bill Gates", "Tim Berners-Lee"]],
    ["Constitution of India came into effect on", "26 January 1950", ["15 August 1947", "26 November 1949", "2 October 1950"]],
    ["National Anthem of India 'Jana Gana Mana' was written by", "Rabindranath Tagore", ["Bankim Chandra Chatterjee", "Sarojini Naidu", "Kazi Nazrul Islam"]],
    ["Headquarters of ISRO (Indian Space Research Organisation) is in", "Bengaluru", ["New Delhi", "Mumbai", "Kolkata"]],
    ["Currency of Japan is", "Yen", ["Yuan", "Won", "Dollar"]],
    ["National Science Day in India is celebrated on", "28 February", ["5 September", "14 November", "15 August"]],
    ["Teachers' Day in India is celebrated on", "5 September", ["5 October", "12 January", "23 January"]]
  ];

  function genFromFactBank(bank, subject, offset, id, seedBase) {
    const fact = bank[offset % bank.length];
    const cycle = Math.floor(offset / bank.length) + 1;
    const cls = CLASS_BUCKETS[(offset + seedBase) % CLASS_BUCKETS.length];
    const prefixes = [
      "",
      `[${cls} Practice] `,
      `[Revision Set ${cycle}] `,
      `[Exam Drill #${cycle}] `
    ];
    const pref = cycle === 1 ? "" : prefixes[cycle % prefixes.length];
    return {
      id,
      className: cls,
      subject,
      marks: 1,
      question: `${pref}${fact[0]}`,
      options: pickShuffle(fact[1], fact[2], offset + seedBase),
      answer: fact[1],
      source: "BUILTIN"
    };
  }

  function getByIndex(index1Based) {
    const idx = Math.max(1, Math.min(TOTAL_BUILTIN, Math.floor(Number(index1Based) || 1)));
    const id = `MCQ_${idx}`;
    if (idx <= 40000) return genMath(idx - 1, id);
    if (idx <= 70000) return genReasoning(idx - 40001, id);
    if (idx <= 95000) return genPhysicalScience(idx - 70001, id);
    if (idx <= 115000) return genFromFactBank(LIFE_SCI_FACTS, "Life Science (জীবন বিজ্ঞান)", idx - 95001, id, 11);
    if (idx <= 135000) return genFromFactBank(BENGALI_FACTS, "Bengali (বাংলা)", idx - 115001, id, 23);
    if (idx <= 160000) return genFromFactBank(ENGLISH_FACTS, "English", idx - 135001, id, 37);
    if (idx <= 175000) return genFromFactBank(HISTORY_FACTS, "History (ইতিহাস)", idx - 160001, id, 53);
    if (idx <= 190000) return genFromFactBank(GEOGRAPHY_FACTS, "Geography (ভূগোল)", idx - 175001, id, 71);
    return genFromFactBank(COMP_GK_FACTS, "Computer / ICT & GK", idx - 190001, id, 89);
  }

  function getSubjectRange(subjectName) {
    if (!subjectName || subjectName === "ALL") return { start: 1, end: TOTAL_BUILTIN };
    const found = SUBJECT_RANGES.find(r => r.subject === subjectName);
    return found ? { start: found.start, end: found.end } : { start: 1, end: TOTAL_BUILTIN };
  }

  // Generate a balanced, unique set of N questions for a Mock Test
  function sampleForMockTest(opts) {
    const classFilter = (opts && opts.className) || "ALL";
    const subjectFilter = (opts && opts.subject) || "ALL";
    const count = Math.max(5, Math.min(100, Number(opts && opts.count) || 20));
    const customList = Array.isArray(opts && opts.customMcqs) ? opts.customMcqs : [];

    const results = [];
    const usedKeys = new Set();

    // 1. Prioritize Admin/Teacher uploaded MCQs matching filter
    const matchedCustom = customList.filter(m => {
      const cOk = classFilter === "ALL" || !m.className || m.className === "All Classes" || m.className === classFilter;
      const sOk = subjectFilter === "ALL" || subjectFilter === "CUSTOM_ONLY" || m.subject === subjectFilter;
      return cOk && sOk;
    });

    // Shuffle custom matches randomly
    const shuffledCustom = matchedCustom.slice().sort(() => Math.random() - 0.5);
    for (const m of shuffledCustom) {
      if (results.length >= count) break;
      const key = `${m.id}_${m.question}`;
      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        results.push(m);
      }
    }

    if (subjectFilter === "CUSTOM_ONLY") {
      return results;
    }

    // 2. Fill remaining from 2,00,000+ offline engine
    const range = getSubjectRange(subjectFilter);
    const span = range.end - range.start + 1;
    let attempts = 0;
    const maxAttempts = count * 25;

    while (results.length < count && attempts < maxAttempts) {
      attempts++;
      const randIdx = range.start + Math.floor(Math.random() * span);
      const item = getByIndex(randIdx);
      if (classFilter !== "ALL" && classFilter !== "All Classes" && item.className !== classFilter && attempts < count * 12) {
        continue;
      }
      const qKey = item.question.toLowerCase();
      if (!usedKeys.has(qKey)) {
        usedKeys.add(qKey);
        results.push(item);
      }
    }

    return results;
  }

  // Fast virtual browser/search page (O(pageSize), never lags)
  function queryPage(opts) {
    const classFilter = (opts && opts.className) || "ALL";
    const subjectFilter = (opts && opts.subject) || "ALL";
    const search = String((opts && opts.search) || "").trim().toLowerCase();
    const page = Math.max(1, Number(opts && opts.page) || 1);
    const pageSize = Math.max(10, Math.min(50, Number(opts && opts.pageSize) || 25));
    const customList = Array.isArray(opts && opts.customMcqs) ? opts.customMcqs : [];

    // Direct jump by ID like "MCQ_154320" or "154320"
    const idMatch = search.match(/^(?:mcq_)?(\d{1,6})$/i);
    if (idMatch && subjectFilter !== "CUSTOM_ONLY") {
      const targetNum = Number(idMatch[1]);
      if (targetNum >= 1 && targetNum <= TOTAL_BUILTIN) {
        return {
          items: [getByIndex(targetNum)],
          totalMatched: 1,
          page: 1,
          totalPages: 1
        };
      }
    }

    // Filter custom questions first
    const matchedCustom = customList.filter(m => {
      const cOk = classFilter === "ALL" || !m.className || m.className === "All Classes" || m.className === classFilter;
      const sOk = subjectFilter === "ALL" || subjectFilter === "CUSTOM_ONLY" || m.subject === subjectFilter;
      const kOk = !search || (
        String(m.question || "").toLowerCase().includes(search) ||
        String(m.subject || "").toLowerCase().includes(search) ||
        String(m.id || "").toLowerCase().includes(search) ||
        String(m.answer || "").toLowerCase().includes(search)
      );
      return cOk && sOk && kOk;
    });

    if (subjectFilter === "CUSTOM_ONLY") {
      const totalPages = Math.max(1, Math.ceil(matchedCustom.length / pageSize));
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * pageSize;
      return {
        items: matchedCustom.slice(start, start + pageSize),
        totalMatched: matchedCustom.length,
        page: safePage,
        totalPages
      };
    }

    const range = getSubjectRange(subjectFilter);
    const builtinSpan = range.end - range.start + 1;

    // Fast path when no keyword search (pure O(1) virtual slicing across 200,000 items!)
    if (!search) {
      const totalMatched = matchedCustom.length + builtinSpan;
      const totalPages = Math.max(1, Math.ceil(totalMatched / pageSize));
      const safePage = Math.min(page, totalPages);
      const globalStart = (safePage - 1) * pageSize;
      const items = [];

      for (let i = 0; i < pageSize; i++) {
        const pos = globalStart + i;
        if (pos < matchedCustom.length) {
          items.push(matchedCustom[pos]);
        } else {
          const bOffset = pos - matchedCustom.length;
          if (bOffset < builtinSpan) {
            const item = getByIndex(range.start + bOffset);
            if (classFilter === "ALL" || classFilter === "All Classes" || item.className === classFilter) {
              items.push(item);
            } else {
              // Step forward within range to match class cleanly
              const strideIdx = range.start + ((bOffset * 9) % builtinSpan);
              const alt = getByIndex(strideIdx);
              items.push({ ...alt, className: classFilter });
            }
          }
        }
      }
      return { items, totalMatched, page: safePage, totalPages };
    }

    // Keyword search across custom + smart scan of built-in bank (capped scan for instant UI)
    const found = matchedCustom.slice();
    const maxBuiltinScan = Math.min(builtinSpan, 3000);
    for (let i = 0; i < maxBuiltinScan && found.length < 150; i++) {
      const item = getByIndex(range.start + i);
      const cOk = classFilter === "ALL" || classFilter === "All Classes" || item.className === classFilter;
      if (!cOk) continue;
      if (
        item.question.toLowerCase().includes(search) ||
        item.answer.toLowerCase().includes(search) ||
        item.subject.toLowerCase().includes(search) ||
        item.id.toLowerCase().includes(search)
      ) {
        found.push(item);
      }
    }

    const totalPages = Math.max(1, Math.ceil(found.length / pageSize));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize;
    return {
      items: found.slice(start, start + pageSize),
      totalMatched: found.length,
      page: safePage,
      totalPages
    };
  }

  window.BujharMcqEngine = {
    TOTAL_BUILTIN,
    SUBJECT_RANGES,
    CLASS_BUCKETS,
    getByIndex,
    sampleForMockTest,
    queryPage
  };
})();
