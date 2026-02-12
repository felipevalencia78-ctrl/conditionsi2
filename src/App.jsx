// App React – La condition (si + présent → présent / impératif)
// Version gamifiée: Home (règle) → Quiz (10 Q) → Résultats + Révision
// ✅ Version "réponse écrite" (plus de QCM)
// Colle ce fichier dans src/App.jsx (Vite + React)

import React, { useMemo, useState } from "react";

// -----------------------------
// Helpers
// -----------------------------
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  }
  return a;
}

function capitalize(s) {
  const str = String(s || "").trim();
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function normalizeVerb(v) {
  const vv = String(v || "").trim();
  if (vv === "etre") return "être";
  return vv;
}

// Strict: on ne tolère PAS les variations d’accents/traits d’union.
// On tolère uniquement les espaces au début/fin.
function isCorrectStrict(userInput, correctText) {
  return String(userInput ?? "").trim() === String(correctText ?? "").trim();
}

function extractSiMeta(sentence) {
  // Ex: "Si vous ____ (vouloir) réserver, ..." -> subject="vous" ; verb="vouloir"
  const s = String(sentence || "");
  if (!s.startsWith("Si ")) return null;

  const idxBlank = s.indexOf("____");
  if (idxBlank === -1) return null;

  const subject = s.slice(3, idxBlank).trim();

  const open = s.indexOf("(", idxBlank);
  const close = s.indexOf(")", open + 1);
  if (open === -1 || close === -1) return null;

  const verb = normalizeVerb(s.slice(open + 1, close));
  if (!subject || !verb) return null;

  return { subject, verb };
}

function siConjugationLine(sentence, presentForm) {
  // Format voulu: "Vouloir au présent : vous voulez"
  const meta = extractSiMeta(sentence);
  if (!meta || !presentForm) return null;
  return `${capitalize(meta.verb)} au présent : ${meta.subject} ${presentForm}`;
}

// IMPORTANT didactique:
// Ici, on travaille la condition réelle (et non le temps "conditionnel").
// Structure:
//   - Si + présent  → présent
//   - Si + présent  → impératif

// ✅ Version écrite: on stocke "answer" (la réponse attendue)
const QUESTIONS = [
  // 1–5 : compléter la conséquence (présent / impératif)
  {
    id: 1,
    type: "si + présent → présent",
    mode: "consequence",
    prompt: "Complétez la phrase :",
    sentence: "Si tu as le temps, tu ____ (venir) avec nous.",
    answer: "viens",
  },
  {
    id: 2,
    type: "si + présent → impératif",
    mode: "consequence",
    prompt: "Complétez la phrase :",
    sentence: "Si tu es fatigué, ____ (se reposer) un peu.",
    answer: "repose-toi",
  },
  {
    id: 3,
    type: "si + présent → présent",
    mode: "consequence",
    prompt: "Complétez la phrase :",
    sentence: "Si on finit tôt, on ____ (aller) au cinéma.",
    answer: "va",
  },
  {
    id: 4,
    type: "si + présent → impératif",
    mode: "consequence",
    prompt: "Complétez la phrase :",
    sentence: "Si vous avez un problème, ____ (aller) au guichet.",
    answer: "allez",
  },
  {
    id: 5,
    type: "si + présent → présent",
    mode: "consequence",
    prompt: "Complétez la phrase :",
    sentence: "Si nous sommes en retard, le train ____ (partir) sans nous.",
    answer: "part",
  },

  // 6–10 : compléter la proposition en SI (présent)
  {
    id: 6,
    type: "si + présent",
    mode: "si",
    prompt: "Complétez la phrase :",
    sentence: "Si tu ____ (avoir) besoin, appelle-moi.",
    answer: "as",
  },
  {
    id: 7,
    type: "si + présent",
    mode: "si",
    prompt: "Complétez la phrase :",
    sentence: "Si vous ____ (vouloir) réserver, faites-le aujourd'hui.",
    answer: "voulez",
  },
  {
    id: 8,
    type: "si + présent",
    mode: "si",
    prompt: "Complétez la phrase :",
    sentence: "Si on ____ (finir) tôt, on va au café.",
    answer: "finit",
  },
  {
    id: 9,
    type: "si + présent",
    mode: "si",
    prompt: "Complétez la phrase :",
    sentence: "Si tu ____ (être) libre, tu peux passer chez moi.",
    answer: "es",
  },
  {
    id: 10,
    type: "si + présent",
    mode: "si",
    prompt: "Complétez la phrase :",
    sentence: "Si elle ____ (pouvoir) venir, on commence à 19h.",
    answer: "peut",
  },
];

const XP_PER_GOOD = 10;

const THEMES = {
  light: {
    pageBg: "linear-gradient(135deg, #eef2ff 0%, #fdf2f8 50%, #ecfeff 100%)",
    text: "#111827",
    muted: "#374151",
    cardBg: "rgba(255, 255, 255, 0.78)",
    cardBorder: "rgba(229, 231, 235, 0.95)",
    shadow: "0 12px 30px rgba(0,0,0,0.10)",
    pillBg: "rgba(255, 255, 255, 0.65)",
    pillBorder: "rgba(229, 231, 235, 0.95)",
    secondaryBg: "rgba(255, 255, 255, 0.80)",
    secondaryText: "#111827",
    barBg: "rgba(229, 231, 235, 0.90)",
    barFill: "#111827",
  },
  dark: {
    pageBg: "linear-gradient(135deg, #0b1220 0%, #111827 40%, #0b1220 100%)",
    text: "#f9fafb",
    muted: "#cbd5e1",
    cardBg: "rgba(17, 24, 39, 0.72)",
    cardBorder: "rgba(148, 163, 184, 0.25)",
    shadow: "0 16px 40px rgba(0,0,0,0.55)",
    pillBg: "rgba(30, 41, 59, 0.70)",
    pillBorder: "rgba(148, 163, 184, 0.25)",
    secondaryBg: "rgba(30, 41, 59, 0.65)",
    secondaryText: "#f9fafb",
    barBg: "rgba(148, 163, 184, 0.25)",
    barFill: "#f9fafb",
  },
};

// -----------------------------
// Self-tests (dev only)
// -----------------------------
function runSelfTests() {
  if (!Array.isArray(QUESTIONS) || QUESTIONS.length !== 10) {
    throw new Error("Self-test failed: QUESTIONS must contain 10 items.");
  }

  const ids = QUESTIONS.map((q) => q.id);
  if (new Set(ids).size !== ids.length) {
    throw new Error("Self-test failed: question ids must be unique.");
  }

  for (const q of QUESTIONS) {
    if (!q.sentence || typeof q.sentence !== "string") {
      throw new Error("Self-test failed: each question must have a sentence.");
    }
    if (!q.answer || typeof q.answer !== "string") {
      throw new Error("Self-test failed: each question must have an answer string.");
    }
  }

  // Test du helper de conjugaison
  const line = siConjugationLine("Si vous ____ (vouloir) réserver, ...", "voulez");
  if (line !== "Vouloir au présent : vous voulez") {
    throw new Error("Self-test failed: siConjugationLine output mismatch.");
  }

  // Tests stricte
  if (isCorrectStrict("repose-toi", "repose-toi") !== true) throw new Error("Self-test failed: strict equality.");
  if (isCorrectStrict("repose toi", "repose-toi") !== false) throw new Error("Self-test failed: hyphen must be strict.");
}

try {
  const mode = typeof import.meta !== "undefined" && import.meta.env ? import.meta.env.MODE : "production";
  if (typeof window !== "undefined" && mode !== "production") {
    runSelfTests();
  }
} catch (e) {
  // eslint-disable-next-line no-console
  console.error(e);
}

export default function App() {
  const [theme, setTheme] = useState("light");
  const t = THEMES[theme];

  const [screen, setScreen] = useState("home"); // home | quiz | results
  const [idx, setIdx] = useState(0);
  const [quizQuestions, setQuizQuestions] = useState([]);

  // ✅ Réponse écrite
  const [inputValue, setInputValue] = useState("");
  const [showFeedback, setShowFeedback] = useState(false);

  // Réponses vérifiées
  const [answersById, setAnswersById] = useState({});

  // Home state
  const [reviewOpen, setReviewOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);

  const q = quizQuestions[idx];

  const score = useMemo(() => {
    return Object.values(answersById).filter((a) => a.correct).length;
  }, [answersById]);

  const xp = useMemo(() => score * XP_PER_GOOD, [score]);

  function resetGame() {
    setIdx(0);
    setQuizQuestions([]);
    setInputValue("");
    setShowFeedback(false);
    setAnswersById({});
    setReviewOpen(false);
    setRulesOpen(false);
    setScreen("home");
  }

  function start() {
    const shuffled = shuffle(QUESTIONS);
    setQuizQuestions(shuffled);
    setIdx(0);
    setInputValue("");
    setShowFeedback(false);
    setAnswersById({});
    setReviewOpen(false);
    setRulesOpen(false);
    setScreen("quiz");
  }

  function goHomeFromQuiz() {
    setScreen("home");
  }

  function resumeQuiz() {
    if (!quizQuestions.length) return;
    setScreen("quiz");
    const currentQ = quizQuestions[idx];
    if (!currentQ) return;

    const saved = answersById[currentQ.id];
    if (saved) {
      setInputValue(saved.chosen);
      setShowFeedback(true);
      return;
    }

    setInputValue("");
    setShowFeedback(false);
  }

  function verify() {
    if (!q) return;
    const user = String(inputValue || "").trim();
    if (!user) return;

    const ok = isCorrectStrict(user, q.answer);

    setAnswersById((prev) => {
      const next = { ...prev };
      next[q.id] = {
        id: q.id,
        type: q.type,
        sentence: q.sentence,
        prompt: q.prompt,
        chosen: user,
        correct: ok,
        correctText: q.answer,
      };
      return next;
    });

    setShowFeedback(true);
  }

  function loadQuestionState(targetIdx) {
    const target = quizQuestions[targetIdx];
    if (!target) return;

    const saved = answersById[target.id];
    if (saved) {
      setInputValue(saved.chosen);
      setShowFeedback(true);
      return;
    }

    setInputValue("");
    setShowFeedback(false);
  }

  function next() {
    const last = idx >= quizQuestions.length - 1;
    if (last) {
      setScreen("results");
      return;
    }
    const newIdx = idx + 1;
    setIdx(newIdx);
    loadQuestionState(newIdx);
  }

  function back() {
    if (idx <= 0) return;
    const newIdx = idx - 1;
    setIdx(newIdx);
    loadQuestionState(newIdx);
  }

  const progress = quizQuestions.length ? Math.round(((idx + 1) / quizQuestions.length) * 100) : 0;
  const isLast = quizQuestions.length ? idx >= quizQuestions.length - 1 : false;

  const cardStyle = {
    border: "1px solid " + t.cardBorder,
    borderRadius: 18,
    padding: 20,
    background:
      theme === "dark"
        ? "linear-gradient(180deg, rgba(15,23,42,0.95) 0%, rgba(30,64,175,0.55) 24%, rgba(59,130,246,0.25) 42%, " + t.cardBg + " 65%)"
        : "linear-gradient(180deg, rgba(15,23,42,0.85) 0%, rgba(30,64,175,0.45) 26%, rgba(59,130,246,0.20) 44%, " + t.cardBg + " 65%)",
    boxShadow: t.shadow,
    backdropFilter: "blur(10px)",
    WebkitBackdropFilter: "blur(10px)",
    maxHeight: "calc(100vh - 220px)",
    overflowY: "auto",
    overscrollBehavior: "contain",
  };

  const primary = {
    padding: "14px 36px",
    minWidth: 220,
    borderRadius: 999,
    border: "none",
    background:
      theme === "dark"
        ? "linear-gradient(135deg, #38bdf8 0%, #22c55e 100%)"
        : "linear-gradient(135deg, #6366f1 0%, #22c55e 100%)",
    color: "#ffffff",
    cursor: "pointer",
    fontWeight: 900,
    fontSize: 16,
    boxShadow:
      theme === "dark"
        ? "0 8px 24px rgba(56,189,248,0.35)"
        : "0 8px 24px rgba(99,102,241,0.35)",
  };

  const secondary = {
    padding: "12px 16px",
    borderRadius: 12,
    border: "1px solid " + t.pillBorder,
    background: t.secondaryBg,
    color: t.secondaryText,
    cursor: "pointer",
    fontWeight: 900,
  };

  const pill = {
    display: "inline-block",
    padding: "6px 10px",
    borderRadius: 999,
    background: t.pillBg,
    border: "1px solid " + t.pillBorder,
    fontSize: 12,
    color: t.text,
  };

  const feedbackText = useMemo(() => {
    if (!q) return "";

    if (q.mode === "si") {
      return siConjugationLine(q.sentence, q.answer) || "Verbe au présent : (conjugaison)";
    }

    if (q.type.includes("impératif")) {
      return "Après si + présent, on peut donner un conseil ou une instruction à l’impératif.";
    }

    return "Avec si + présent, la conséquence est au présent.";
  }, [q ? q.id : 0]);

  const verifiedCurrent = q ? Boolean(answersById[q.id]) : false;

  return (
    <>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <div
        style={{
          minHeight: "100vh",
          height: "100vh",
          overflow: "hidden",
          background: t.pageBg,
          padding: "28px 14px",
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Arial",
          color: t.text,
        }}
      >
        <div style={{ maxWidth: 820, margin: "0 auto" }}>
          {/* Header + Theme toggle */}
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: 12,
              marginBottom: 14,
            }}
          >
            <div>
              <h1 style={{ margin: 0, fontSize: 28 }}>⚡ La condition – Si + présent</h1>
              <p style={{ margin: "6px 0 0", color: t.muted }}>
                Objectif : pratiquer la structure <strong>si + présent</strong> pour exprimer une conséquence au{" "}
                <strong>présent</strong> ou donner une <strong>consigne</strong> (à l’<strong>impératif</strong>).
              </p>
            </div>
            <button
              style={{
                padding: "10px 12px",
                borderRadius: 12,
                border: "1px solid " + t.pillBorder,
                background: t.secondaryBg,
                color: t.secondaryText,
                cursor: "pointer",
                fontWeight: 900,
                whiteSpace: "nowrap",
              }}
              onClick={() => setTheme((v) => (v === "light" ? "dark" : "light"))}
              title="Changer le thème"
              type="button"
            >
              {theme === "light" ? "🌙 Mode sombre" : "☀️ Mode clair"}
            </button>
          </div>

          {/* HOME — mêmes couleurs/boutons */}
          {screen === "home" && (
            <div style={cardStyle}>
              <div style={{ marginBottom: 12 }}>
                <h2
                  style={{
                    margin: "0 0 14px",
                    fontSize: 20,
                    fontWeight: 900,
                    letterSpacing: "0.5px",
                    textAlign: "center",
                  }}
                >
                  Règle rapide
                </h2>

                <div style={{ display: "grid", gap: 10 }}>
                  <div
                    style={{
                      background: theme === "dark" ? "rgba(30,41,59,0.55)" : "rgba(249,250,251,0.9)",
                      border: "1px solid " + t.pillBorder,
                      borderRadius: 12,
                      padding: 12,
                      textAlign: "center",
                    }}
                  >
                    <strong>Si + présent</strong> → conséquence au <strong>présent</strong>.
                  </div>
                  <div
                    style={{
                      background: theme === "dark" ? "rgba(30,41,59,0.55)" : "rgba(249,250,251,0.9)",
                      border: "1px solid " + t.pillBorder,
                      borderRadius: 12,
                      padding: 12,
                      textAlign: "center",
                    }}
                  >
                    <strong>Si + présent</strong> → conséquence à l’<strong>impératif</strong>.
                  </div>
                </div>
              </div>

              <div style={{ marginBottom: 14, textAlign: "center" }}>
                <h2 style={{ margin: "0 0 10px", fontSize: 18, textAlign: "center" }}>Exemples</h2>
                <ul style={{ listStyle: "none", margin: 0, padding: 0, lineHeight: 1.7 }}>
                  <li style={{ marginBottom: 6 }}>
                    <span style={{ color: "#6366f1", fontWeight: 800 }}>Si</span> je veux lire, je{" "}
                    <strong style={{ color: "#16a34a" }}>vais</strong> à la bibliothèque.
                  </li>
                  <li>
                    <span style={{ color: "#6366f1", fontWeight: 800 }}>Si</span> tu es malade,{" "}
                    <strong style={{ color: "#16a34a" }}>va</strong> à la pharmacie !
                  </li>
                </ul>
              </div>

              <div style={{ display: "flex", justifyContent: "center", marginTop: 10, gap: 10, flexWrap: "wrap" }}>
                <button style={primary} onClick={start} type="button">
                  S’entraîner
                </button>

                {quizQuestions.length > 0 && (
                  <button style={primary} onClick={resumeQuiz} type="button">
                    Reprendre
                  </button>
                )}
              </div>
            </div>
          )}

          {/* QUIZ — réponse écrite */}
          {screen === "quiz" && q && (
            <div style={cardStyle}>
              {/* Score / XP / Progress */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 10,
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 12,
                }}
              >
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  <span style={pill}>
                    Question {idx + 1} / {quizQuestions.length}
                  </span>
                  <span style={pill}>Score: {score}</span>
                  <span style={pill}>XP: ⚡ {xp}</span>
                </div>
                <div style={{ minWidth: 220, flex: 1 }}>
                  <div style={{ height: 10, background: t.barBg, borderRadius: 999, overflow: "hidden" }}>
                    <div style={{ width: progress + "%", height: "100%", background: t.barFill }} />
                  </div>
                  <div style={{ fontSize: 12, color: t.muted, marginTop: 4, textAlign: "right" }}>{progress}%</div>
                </div>
              </div>

              {/* Question */}
              <div key={q.id} style={{ marginBottom: 10, animation: "fadeIn 220ms ease-out" }}>
                {/* Bandeau consigne */}
                <div
                  style={{
                    marginBottom: 10,
                    padding: "8px 12px",
                    borderRadius: 999,
                    background: theme === "dark" ? "rgba(30,41,59,0.65)" : "rgba(243,244,246,0.95)",
                    border: "1px solid " + t.pillBorder,
                    textAlign: "center",
                    fontWeight: 900,
                  }}
                >
                  {q.prompt}
                </div>

                {/* Phrase (input intégré) */}
                <div
                  style={{
                    fontSize: 20,
                    fontWeight: 900,
                    lineHeight: 1.35,
                    textAlign: "center",
                    marginTop: 2,
                  }}
                >
                  {(() => {
                    const parts = String(q.sentence || "").split("____");
                    const left = parts[0] ?? "";
                    const right = parts.slice(1).join("____") ?? "";
                    const hasBlank = parts.length > 1;
                    if (!hasBlank) return <span>{q.sentence}</span>;

                    return (
                      <span>
                        {left}
                        <input
                          value={inputValue}
                          onChange={(e) => setInputValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") verify();
                          }}
                          disabled={showFeedback}
                          placeholder="…"
                          style={{
                            display: "inline-block",
                            width: "min(220px, 36vw)",
                            minWidth: 140,
                            padding: "10px 12px",
                            margin: "0 8px",
                            borderRadius: 12,
                            border: "1px solid " + t.pillBorder,
                            background: theme === "dark" ? "rgba(30,41,59,0.55)" : "rgba(249,250,251,0.9)",
                            color: t.text,
                            fontSize: 16,
                            fontWeight: 900,
                            outline: "none",
                            textAlign: "center",
                            verticalAlign: "baseline",
                          }}
                        />
                        {right}
                      </span>
                    );
                  })()}
                </div>

                {/* Lien règles */}
                <div style={{ marginTop: 6, textAlign: "center" }}>
                  <button
                    onClick={() => setRulesOpen(true)}
                    style={{ ...secondary, padding: "8px 12px", borderRadius: 999, fontSize: 12, fontWeight: 900 }}
                    type="button"
                  >
                    Revoir les règles
                  </button>
                </div>
              </div>

              {/* Bouton Vérifier – apparaît dès qu’il y a du texte */}
              {String(inputValue || "").trim() && !showFeedback && !verifiedCurrent && (
                <div style={{ display: "flex", justifyContent: "center", marginTop: 14 }}>
                  <button style={primary} onClick={verify} type="button">
                    Vérifier
                  </button>
                </div>
              )}

              {/* Feedback + navigation */}
              {showFeedback && (
                <div
                  style={{
                    marginTop: 14,
                    padding: 12,
                    borderRadius: 12,
                    border: "1px solid " + t.pillBorder,
                    background: answersById[q.id]?.correct
                      ? theme === "dark"
                        ? "rgba(34,197,94,0.25)"
                        : "rgba(34,197,94,0.18)"
                      : theme === "dark"
                      ? "rgba(239,68,68,0.25)"
                      : "rgba(239,68,68,0.18)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      gap: 10,
                      marginBottom: 10,
                      flexWrap: "wrap",
                      justifyContent: "center",
                    }}
                  >
                    <button style={primary} onClick={goHomeFromQuiz} type="button">
                      Accueil
                    </button>
                    <button style={primary} onClick={next} type="button">
                      {isLast ? "Terminer" : "Suivant"}
                    </button>
                  </div>

                  {answersById[q.id]?.correct ? (
                    <div style={{ fontWeight: 900, fontSize: 16, textAlign: "center" }}>Bravo !</div>
                  ) : (
                    <div style={{ fontWeight: 900, fontSize: 16, textAlign: "center" }}>Attention !</div>
                  )}

                  <div style={{ marginTop: 6, color: t.muted, textAlign: "center" }}>
                    <em>{feedbackText}</em>
                  </div>

                  {!answersById[q.id]?.correct && (
                    <div style={{ marginTop: 8, color: t.muted, textAlign: "center" }}>
                      Réponse correcte : <strong style={{ color: "#16a34a" }}>{q.answer}</strong>
                    </div>
                  )}

                  <div style={{ marginTop: 8, color: t.muted, textAlign: "center" }}>
                    Ta réponse :{" "}
                    <strong style={{ color: answersById[q.id]?.correct ? "#16a34a" : "#dc2626" }}>
                      {answersById[q.id]?.chosen ?? "—"}
                    </strong>
                  </div>
                </div>
              )}

              {/* Modal règles */}
              {rulesOpen && (
                <div
                  role="dialog"
                  aria-modal="true"
                  onClick={() => setRulesOpen(false)}
                  style={{
                    position: "fixed",
                    inset: 0,
                    background: "rgba(0,0,0,0.45)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: 16,
                    zIndex: 50,
                  }}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      width: "min(720px, 100%)",
                      borderRadius: 18,
                      border: "1px solid " + t.cardBorder,
                      background: t.cardBg,
                      boxShadow: t.shadow,
                      backdropFilter: "blur(10px)",
                      WebkitBackdropFilter: "blur(10px)",
                      padding: 18,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                      <div style={{ fontWeight: 900, fontSize: 18 }}>Règles</div>
                      <button type="button" onClick={() => setRulesOpen(false)} style={{ ...secondary, padding: "8px 12px" }}>
                        Fermer
                      </button>
                    </div>

                    <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
                      <div
                        style={{
                          background: theme === "dark" ? "rgba(30,41,59,0.55)" : "rgba(249,250,251,0.9)",
                          border: "1px solid " + t.pillBorder,
                          borderRadius: 12,
                          padding: 12,
                          textAlign: "center",
                        }}
                      >
                        <strong>Si + présent</strong> → conséquence au <strong>présent</strong>.
                      </div>
                      <div
                        style={{
                          background: theme === "dark" ? "rgba(30,41,59,0.55)" : "rgba(249,250,251,0.9)",
                          border: "1px solid " + t.pillBorder,
                          borderRadius: 12,
                          padding: 12,
                          textAlign: "center",
                        }}
                      >
                        <strong>Si + présent</strong> → conséquence à l’<strong>impératif</strong>.
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* RESULTS — même style + révision */}
          {screen === "results" && (
            <div style={cardStyle}>
              <h2 style={{ margin: 0, fontSize: 22 }}>🏆 Résultats</h2>
              <p style={{ margin: "8px 0 0", color: t.muted }}>
                Score final : <strong>{score}</strong> / {quizQuestions.length} — XP total : <strong>⚡ {xp}</strong>
              </p>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
                <button style={primary} onClick={() => setReviewOpen((v) => !v)} type="button">
                  {reviewOpen ? "Fermer la révision" : "Revoir mes réponses"}
                </button>
                <button style={secondary} onClick={resetGame} type="button">
                  🔄 Recommencer
                </button>
              </div>

              {reviewOpen && (
                <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
                  {quizQuestions.map((qq, i) => {
                    const a = answersById[qq.id];
                    const correctText = qq.answer;
                    const isCorrect = Boolean(a?.correct);

                    const bgOk = theme === "dark" ? "rgba(34,197,94,0.14)" : "rgba(34,197,94,0.10)";
                    const bgBad = theme === "dark" ? "rgba(239,68,68,0.18)" : "rgba(239,68,68,0.12)";
                    const borderOk = theme === "dark" ? "rgba(34,197,94,0.55)" : "#16a34a";
                    const borderBad = theme === "dark" ? "rgba(239,68,68,0.55)" : "#dc2626";

                    return (
                      <div
                        key={qq.id}
                        style={{
                          border: "1px solid " + (isCorrect ? borderOk : borderBad),
                          borderRadius: 12,
                          padding: 12,
                          background: isCorrect ? bgOk : bgBad,
                        }}
                      >
                        <div style={{ fontWeight: 900 }}>
                          {i + 1}. <span style={{ color: t.muted, fontWeight: 800 }}>({qq.type})</span>
                        </div>

                        <div style={{ marginTop: 6, fontWeight: 900 }}>{qq.sentence}</div>

                        <div style={{ marginTop: 8, color: t.muted }}>
                          Ta réponse :{" "}
                          <strong style={{ color: isCorrect ? "#16a34a" : "#dc2626" }}>{a?.chosen ?? "—"}</strong>
                        </div>

                        <div style={{ marginTop: 4, color: t.muted }}>
                          Réponse correcte : <strong style={{ color: "#16a34a" }}>{correctText ?? "—"}</strong>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div style={{ marginTop: 14, textAlign: "center", color: t.muted, fontSize: 12 }}>
            © Felipe VL - Produit Grammaire FLE
          </div>
        </div>
      </div>
    </>
  );
}
