# Rotorcraft Academy (PPL-H)

> **The specialized online ground school exam preparation platform built exclusively for Private Pilot License Helicopter [PPL(H)] students, flight instructors, and Approved Training Organizations (ATOs).**
> **Primary Regulatory Framework:** South African Civil Aviation Authority (SACAA) PPL(H) Theoretical Standards.

---

## 🚁 Core Value Proposition

Existing aviation examination platforms default to fixed-wing aircraft theory and aerofoils. Rotorcraft Academy isolates rotary-wing dynamics across all 8 core subjects:
- **Principles of Flight — Helicopter [PoF(H)]**
- **Aircraft Technical & General — Helicopter [ATG(H)]**
- **Flight Planning & Performance — Helicopter [FPP(H)]**
- **Air Law & Operational Procedures [ALW(H)]**
- **Meteorology [MET(H)]**
- **Human Performance [HP(H)]**
- **Navigation [NAV(H)]**
- **Radiotelephony / Communications [COM(H)]**

---

## 🎯 3 Specialized Exam Engines

1. **Practice Mode (Mode 1):** Unlimited questions filtered by Subject or Sub-Topic. Instant color-coded feedback with option-by-option rationale and direct "Ask AI Tutor" slide-over drawer pre-loaded with question context.
2. **SACAA Timed Mock Exam Simulator (Mode 2):** Official question counts (30–45 Qs), strict countdown timers (45–60 mins), Question Navigation Grid with "Mark for Review" toggles, hardcoded 75% pass mark threshold, and sub-topic post-submission analysis.
3. **Targeted Weak-Area Auto-Drill (Mode 3):** Automatically identifies sub-topics scoring `< 75%` and compiles focused 10–20 question drills with instant rationales until mastery exceeds 75%.

---

## 🤖 Closed RAG AI Ground School Tutor

To eliminate hallucination and guarantee 100% regulatory accuracy:
- Grounded strictly in:
  - **FAA Helicopter Flying Handbook (FAA-H-8083-21B)**
  - **SACAA PPL(H) Ground School Syllabi**
  - **Robinson R22 / R44 Pilot's Operating Handbooks (POH)**
- Mandatory citations on every factual explanation.
- Fixed-wing aerodynamic principles (e.g. wing flaps, fixed-wing stalling) are strictly barred.
- Out-of-scope queries trigger standard disclaimer directing the student to their flight instructor.

---

## 🏫 ATO Flight School Portal & Clearance Certificate

Flight schools and Chief Flight Instructors (CFIs):
- Monitor cohort pass rates, completed mock exams, and study hours.
- Manage and allocate bulk license seats.
- When a student pilot averages $\ge 75\%$ across all 8 subjects, one-click export generates the official **SACAA Ground Theory Clearance Certificate (PDF)** under SACAA CAR Part 61.02.

---

## 🎨 Design System: "Modern Slate & Electric Rotor"

- **Deep Indigo Navy (`#0F172A`):** Sidebar, primary structural surfaces, high-emphasis text.
- **Electric Rotor Cyan (`#06B6D4` / `#00F0FF`):** Call-to-actions, active progress meters, focus rings, interactive chips.
- **Warm Slate Canvas (`#F1F5F9`):** Eye-friendly background eliminating screen glare.
- **Pure Card White (`#FFFFFF`):** High contrast study cards.
- **Status Tones:** Emerald Green (`#10B981`) for correct/pass, Crimson Red (`#EF4444`) for distractor/fail, Amber Gold (`#F59E0B`) for reviews and alerts.

---

## 🚀 Quickstart & Development

```bash
# 1. Install dependencies
npm install

# 2. Run local development server (configured for Port 3005)
npm run dev

# 3. Open in browser
http://localhost:3005
```

### Fast Persona Switcher (For Testing)
Navigate to `/login` to switch between:
1. **Direct Student Persona:** C. van der Merwe (Active 180-day pass, weak-area alerts).
2. **ATO Flight School Manager:** CFI Mark Thorne (Pretoria Helicopter Training Academy, ATO 0184).
3. **Super Admin Console:** Question CRUD, RAG Ingestion Pipeline, AI Question Drafter.
