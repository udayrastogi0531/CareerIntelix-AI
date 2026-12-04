/**
 * Offline Academic & Deterministic Benchmarking Script for CareerIntelix AI.
 * Evaluates reproducibility, canonical skill extraction precision/recall/F1,
 * ATS discrimination ordering, Career Readiness missing-data handling,
 * RAG curated lexical retrieval Top-3 hit rate, and latency without invoking
 * external APIs or fabricating LLM benchmark claims.
 *
 * Usage: node scripts/evaluate-academic.js
 */
process.env.NODE_ENV = process.env.NODE_ENV || "test";
process.env.MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/eval";
process.env.JWT_SECRET = process.env.JWT_SECRET || "eval-benchmark-secret-0123456789ab";
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || "eval-placeholder-key";

import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { BENCHMARK_CASES, RAG_BENCHMARK_QUERIES } from "../test/fixtures/academicBenchmarkDataset.js";

const percentile = (values, p) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Number(sorted[idx].toFixed(2));
};

const mean = (values) => (values.length ? Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(2)) : 0);

const run = async () => {
  const [{ parseJobDescription }, { computeAtsScore }, { computeDeterministicReadiness }, { CAREER_KNOWLEDGE }, { KnowledgeChunk }] =
    await Promise.all([
      import("../src/services/jdParser.js"),
      import("../src/services/atsEngine.js"),
      import("../src/services/readinessService.js"),
      import("../src/data/careerKnowledge.js"),
      import("../src/models/KnowledgeChunk.js")
    ]);

  const jdLatencies = [];
  const atsLatencies = [];
  let tp = 0;
  let fp = 0;
  let fn = 0;
  let reproducibleCount = 0;
  let totalAtsRuns = 0;
  let monotonicOrderingPass = 0;

  const caseDetails = [];

  for (const item of BENCHMARK_CASES) {
    const t0 = performance.now();
    const parsedJd = parseJobDescription(item.jdText);
    jdLatencies.push(performance.now() - t0);

    const expectedSet = new Set(item.expectedRequiredSkills);
    const extractedSet = new Set(parsedJd.requiredSkills);
    for (const s of extractedSet) {
      if (expectedSet.has(s)) tp += 1;
      else fp += 1;
    }
    for (const s of expectedSet) {
      if (!extractedSet.has(s)) fn += 1;
    }

    const tAts1 = performance.now();
    const strongFirst = computeAtsScore({ resume: item.strongResume, parsedJob: parsedJd });
    atsLatencies.push(performance.now() - tAts1);

    const strongSecond = computeAtsScore({ resume: item.strongResume, parsedJob: parsedJd });
    const weakReport = computeAtsScore({ resume: item.weakResume, parsedJob: parsedJd });

    totalAtsRuns += 1;
    if (strongFirst.score === strongSecond.score && strongFirst.inputHash === strongSecond.inputHash) {
      reproducibleCount += 1;
    }
    if (strongFirst.score > weakReport.score) {
      monotonicOrderingPass += 1;
    }

    caseDetails.push({
      id: item.id,
      strongScore: strongFirst.score,
      weakScore: weakReport.score,
      margin: strongFirst.score - weakReport.score,
      extractedRequiredCount: parsedJd.requiredSkills.length,
      expectedRequiredCount: item.expectedRequiredSkills.length
    });
  }

  const precision = tp + fp ? Number((tp / (tp + fp)).toFixed(4)) : 0;
  const recall = tp + fn ? Number((tp / (tp + fn)).toFixed(4)) : 0;
  const f1 = precision + recall ? Number(((2 * precision * recall) / (precision + recall)).toFixed(4)) : 0;

  // Readiness missing-data handling benchmark
  const tRead0 = performance.now();
  const sparseReadiness = computeDeterministicReadiness({
    latestResume: BENCHMARK_CASES[0].weakResume,
    latestResumeAnalysis: null,
    latestJobMatch: null,
    evaluatedInterviews: [],
    activeRoadmap: null,
    intelligence: null
  });
  const fullReadiness = computeDeterministicReadiness({
    latestResume: BENCHMARK_CASES[0].strongResume,
    latestResumeAnalysis: { result: { score: 86 } },
    latestJobMatch: { result: { match_percentage: 82 } },
    evaluatedInterviews: [{ evaluation: { overallScore: 8 } }],
    activeRoadmap: { completionPercent: 60 },
    userProfile: {
      personalization: { targetRoles: ["Backend Software Engineer"], focusSkills: ["Docker"] },
      profile: { headline: "Backend Engineer", bio: "Building scalable REST services" }
    },
    intelligence: {
      connectedProfileCount: 2,
      sourcesDetail: { github: { analyzedReposCount: 4 } },
      canonicalSkillGraph: [
        { skill: "Node.js", evidenceStrength: "multi-source-evidenced" },
        { skill: "Docker", evidenceStrength: "repository-supported" }
      ],
      multiSourceSkills: ["Node.js"]
    }
  });
  const readinessLatencyMs = Number((performance.now() - tRead0).toFixed(2));
  const appliedWeightSum = Number(
    Object.values(fullReadiness.weightsApplied || {}).reduce((a, b) => a + b, 0).toFixed(4)
  );

  // Offline Lexical RAG Evaluation against curated corpus
  let ragTop3Hits = 0;
  let ragMrrSum = 0;
  const ragLatencies = [];
  const mongod = await MongoMemoryServer.create({ instance: { dbName: "careerintelix_eval" } });
  try {
    await mongoose.connect(mongod.getUri());
    // Seed curated corpus directly with empty embeddings to test lexical ranking
    const docs = CAREER_KNOWLEDGE.map((entry) => ({
      userId: null,
      documentId: `curated:${entry.id}`,
      sourceId: entry.id,
      title: entry.title,
      url: entry.url,
      category: "curated",
      chunkIndex: 0,
      content: entry.content,
      embedding: [],
      embedded: false,
      version: "eval"
    }));
    await KnowledgeChunk.insertMany(docs);

    const stop = new Set("a an and or of to in for on with is are was were be been how what should i do".split(/\s+/));
    const tokenize = (s) =>
      String(s || "")
        .toLowerCase()
        .split(/[^a-z0-9+#.]+/)
        .filter((w) => w.length > 2 && !stop.has(w));

    const stored = await KnowledgeChunk.find({ userId: null }).lean();

    for (const qCase of RAG_BENCHMARK_QUERIES) {
      const tq = performance.now();
      const qTerms = new Set(tokenize(qCase.query));
      const ranked = stored
        .map((chunk) => {
          const docTerms = tokenize(`${chunk.title} ${chunk.content}`);
          let hits = 0;
          for (const t of qTerms) if (docTerms.includes(t)) hits += 1;
          return { sourceId: chunk.sourceId, score: qTerms.size ? hits / qTerms.size : 0 };
        })
        .sort((a, b) => b.score - a.score);
      ragLatencies.push(performance.now() - tq);

      const rankIdx = ranked.slice(0, 5).findIndex((r) => r.sourceId === qCase.expectedDocId);
      if (rankIdx !== -1 && rankIdx < 3) ragTop3Hits += 1;
      if (rankIdx !== -1) ragMrrSum += 1 / (rankIdx + 1);
    }
  } finally {
    await mongoose.disconnect().catch(() => {});
    await mongod.stop();
  }

  const report = {
    generatedAt: new Date().toISOString(),
    environment: {
      nodeVersion: process.version,
      mode: "offline-deterministic-synthetic-benchmark"
    },
    jdSkillExtraction: {
      cases: BENCHMARK_CASES.length,
      truePositives: tp,
      falsePositives: fp,
      falseNegatives: fn,
      precision,
      recall,
      f1
    },
    atsScoring: {
      reproducibilityRate: `${reproducibleCount}/${totalAtsRuns} (${Math.round((reproducibleCount / totalAtsRuns) * 100)}%)`,
      monotonicDiscriminationRate: `${monotonicOrderingPass}/${BENCHMARK_CASES.length}`,
      caseDetails
    },
    careerReadiness: {
      sparseSignalsRejectedCleanly: sparseReadiness.insufficientEvidence === true && sparseReadiness.overallScore === null,
      fullScoreComputed: fullReadiness.overallScore,
      renormalizedWeightSum: appliedWeightSum,
      latencyMs: readinessLatencyMs
    },
    curatedRagLexical: {
      queries: RAG_BENCHMARK_QUERIES.length,
      top3HitRate: `${ragTop3Hits}/${RAG_BENCHMARK_QUERIES.length} (${Math.round((ragTop3Hits / RAG_BENCHMARK_QUERIES.length) * 100)}%)`,
      mrrAt5: Number((ragMrrSum / RAG_BENCHMARK_QUERIES.length).toFixed(4))
    },
    latencyMs: {
      jdParse: { mean: mean(jdLatencies), p95: percentile(jdLatencies, 95) },
      atsScore: { mean: mean(atsLatencies), p95: percentile(atsLatencies, 95) },
      ragLexical: { mean: mean(ragLatencies), p95: percentile(ragLatencies, 95) }
    }
  };

  console.log(JSON.stringify(report, null, 2));
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
