#!/usr/bin/env node
/**
 * End-to-end verification for the Gemini File Search RAG Ground Tutor.
 * Assumes local Next.js dev server is running on http://localhost:3005.
 */

const BASE_URL = process.env.BASE_URL || "http://localhost:3005";

async function postTutor(payload) {
  const res = await fetch(`${BASE_URL}/api/ai-tutor`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function run() {
  console.log(`\n🧪 Testing RAG Ground Tutor against ${BASE_URL}\n`);

  // Test 1: Knowledge Base status
  const kbRes = await fetch(`${BASE_URL}/api/knowledge-base`);
  const kb = await kbRes.json();
  console.log("1️⃣  /api/knowledge-base:", {
    configured: kb.configured,
    engine: kb.engine,
    indexedSubjects: kb.indexedSubjects,
    missingSubjects: kb.missingSubjects,
    bookCount: kb.textbooks?.length,
  });
  if (!kb.configured || (kb.textbooks?.length || 0) < 6) {
    throw new Error("Expected configured=true and at least 6 indexed textbooks");
  }

  // Test 2: Subject-filtered grounded query (ALW_H)
  console.log("\n2️⃣  Testing subject-filtered query (ALW_H — Air Law)...");
  const t2 = await postTutor({
    subjectCode: "ALW_H",
    userPrompt: "What are the minimum safe heights or VFR visibility rules for helicopters in South Africa?",
  });
  console.log("   Status:", t2.status, "| Engine:", t2.data.engine, "| Grounded:", t2.data.is_grounded, "| Refusal:", t2.data.refusal);
  console.log("   Sources count:", t2.data.source_citations?.length, "| Inline supports:", t2.data.grounding_supports?.length);
  console.log("   Answer snippet:", (t2.data.answer || "").slice(0, 220).replace(/\n/g, " ") + "...");
  if (t2.data.source_citations?.[0]) {
    console.log("   First citation:", t2.data.source_citations[0].title, "| Page:", t2.data.source_citations[0].pageNumber ?? "N/A");
    console.log("   Excerpt snippet:", t2.data.source_citations[0].excerpt.slice(0, 140).replace(/\n/g, " ") + "...");
  }
  if (!t2.data.is_grounded || t2.data.refusal || !(t2.data.source_citations?.length > 0)) {
    throw new Error("Expected grounded ALW_H response with textbook citations");
  }

  // Test 3: All-subjects grounded query (HP_H — Hypoxia)
  console.log("\n3️⃣  Testing all-subjects query (Hypoxia)...");
  const t3 = await postTutor({
    userPrompt: "Explain the types of hypoxia covered in the Human Performance textbook.",
  });
  console.log("   Status:", t3.status, "| Grounded:", t3.data.is_grounded, "| Sources:", t3.data.source_citations?.length);
  console.log("   First citation:", t3.data.source_citations?.[0]?.title);
  if (!t3.data.is_grounded || t3.data.refusal || !(t3.data.source_citations?.length > 0)) {
    throw new Error("Expected grounded Hypoxia response with textbook citations");
  }

  // Test 4: Fixed-wing guardrail check
  console.log("\n4️⃣  Testing fixed-wing guardrail...");
  const t4 = await postTutor({
    userPrompt: "How do wing flaps and ailerons work on a Cessna 172 during a stall?",
  });
  console.log("   Refusal:", t4.data.refusal, "| Grounded:", t4.data.is_grounded);
  if (!t4.data.refusal) {
    throw new Error("Expected fixed-wing query to be refused");
  }

  // Test 5: Off-topic guardrail check
  console.log("\n5️⃣  Testing off-topic refusal guardrail...");
  const t5 = await postTutor({
    userPrompt: "Give me a step-by-step recipe for baking a chocolate cake.",
  });
  console.log("   Refusal:", t5.data.refusal, "| Grounded:", t5.data.is_grounded, "| Sources:", t5.data.source_citations?.length);
  console.log("   Refusal text:", (t5.data.answer || "").slice(0, 180));
  if (!t5.data.refusal) {
    throw new Error("Expected off-topic query to be refused");
  }

  console.log("\n✅ ALL 5 RAG GROUND TUTOR TESTS PASSED!\n");
}

run().catch((err) => {
  console.error("\n❌ TEST FAILED:", err.message);
  process.exit(1);
});
