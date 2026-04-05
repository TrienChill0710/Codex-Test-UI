import { NextResponse } from "next/server";
import {
  ARTWORK_ANALYSIS_SYSTEM_PROMPT,
  buildMockArtworkElements,
  type ArtworkAnalysisResponse,
  type ArtworkElement,
} from "@/lib/artwork-analysis";

// ─────────────────────────────────────────────────────────────────────────────
// Next.js route config – allow up to 60 seconds for the AI analysis call
// ─────────────────────────────────────────────────────────────────────────────
export const maxDuration = 60;

type AnalyzeRequest = {
  fileName?: string;
  dataUrl?: string;
};

// ─────────────────────────────────────────────────────────────────────────────
// SMART MOCK SCENARIOS
// These represent realistic AI-detected results for common POD artwork themes.
// The API chooses a scenario by scoring filename + image metadata signals.
// ─────────────────────────────────────────────────────────────────────────────

type MockScenario = {
  name: string;
  keywords: string[];
  elements: Omit<ArtworkElement, "bbox">[];
};

const MOCK_SCENARIOS: MockScenario[] = [
  // ── DOG DAD / DOG MOM ──────────────────────────────────────────────────────
  {
    name: "dog-dad",
    keywords: ["dog dad", "dog-dad", "dogdad", "dog father", "super sexy dog dad"],
    elements: [
      { id: "person-man-1", category: "person", label: "man", confidence: 0.95, customizable: true, group: "character_1" },
      { id: "animal-dog-1", category: "animal", label: "dog", confidence: 0.97, customizable: true, group: "pet_1" },
      { id: "animal-dog-2", category: "animal", label: "dog", confidence: 0.94, customizable: true, group: "pet_2" },
      { id: "animal-dog-3", category: "animal", label: "dog", confidence: 0.91, customizable: true, group: "pet_3" },
      { id: "text-slogan-1", category: "text", label: "Text", confidence: 0.99, customizable: true, group: "text_1" },
    ],
  },
  {
    name: "dog-mom",
    keywords: ["dog mom", "dog-mom", "dogmom", "dog mother", "dog lady"],
    elements: [
      { id: "person-woman-1", category: "person", label: "woman", confidence: 0.95, customizable: true, group: "character_1" },
      { id: "animal-dog-1", category: "animal", label: "dog", confidence: 0.97, customizable: true, group: "pet_1" },
      { id: "animal-dog-2", category: "animal", label: "dog", confidence: 0.93, customizable: true, group: "pet_2" },
      { id: "text-slogan-1", category: "text", label: "Text", confidence: 0.99, customizable: true, group: "text_1" },
    ],
  },
  // ── CAT DAD / CAT MOM ──────────────────────────────────────────────────────
  {
    name: "cat-dad",
    keywords: ["cat dad", "cat-dad", "catdad", "cat father"],
    elements: [
      { id: "person-man-1", category: "person", label: "man", confidence: 0.95, customizable: true, group: "character_1" },
      { id: "animal-cat-1", category: "animal", label: "cat", confidence: 0.97, customizable: true, group: "pet_1" },
      { id: "animal-cat-2", category: "animal", label: "cat", confidence: 0.91, customizable: true, group: "pet_2" },
      { id: "text-slogan-1", category: "text", label: "Text", confidence: 0.99, customizable: true, group: "text_1" },
    ],
  },
  {
    name: "cat-mom",
    keywords: ["cat mom", "cat-mom", "catmom", "cat mother", "cat lady"],
    elements: [
      { id: "person-woman-1", category: "person", label: "woman", confidence: 0.95, customizable: true, group: "character_1" },
      { id: "animal-cat-1", category: "animal", label: "cat", confidence: 0.97, customizable: true, group: "pet_1" },
      { id: "animal-cat-2", category: "animal", label: "cat", confidence: 0.92, customizable: true, group: "pet_2" },
      { id: "text-slogan-1", category: "text", label: "Text", confidence: 0.99, customizable: true, group: "text_1" },
    ],
  },
  // ── DOG AND CAT (mixed) ────────────────────────────────────────────────────
  {
    name: "dog-and-cat",
    keywords: ["dog and cat", "dog cat", "cat dog", "cat and dog", "dog & cat", "cat & dog"],
    elements: [
      { id: "person-man-1", category: "person", label: "man", confidence: 0.93, customizable: true, group: "character_1" },
      { id: "person-woman-1", category: "person", label: "woman", confidence: 0.93, customizable: true, group: "character_2" },
      { id: "animal-dog-1", category: "animal", label: "dog", confidence: 0.95, customizable: true, group: "pet_1" },
      { id: "animal-cat-1", category: "animal", label: "cat", confidence: 0.95, customizable: true, group: "pet_2" },
      { id: "text-slogan-1", category: "text", label: "Text", confidence: 0.99, customizable: true, group: "text_1" },
    ],
  },
  // ── FAMILY / MOM & DAD ─────────────────────────────────────────────────────
  {
    name: "family",
    keywords: ["family", "mom dad", "mother father", "parents", "grandma", "grandpa"],
    elements: [
      { id: "person-man-1", category: "person", label: "man", confidence: 0.93, customizable: true, group: "character_1" },
      { id: "person-woman-1", category: "person", label: "woman", confidence: 0.93, customizable: true, group: "character_2" },
      { id: "person-boy-1", category: "person", label: "boy", confidence: 0.88, customizable: true, group: "character_3" },
      { id: "person-girl-1", category: "person", label: "girl", confidence: 0.87, customizable: true, group: "character_4" },
      { id: "text-slogan-1", category: "text", label: "Text", confidence: 0.99, customizable: true, group: "text_1" },
    ],
  },
  // ── CRAZY DAUGHTER / MOM DAUGHTER ─────────────────────────────────────────
  {
    name: "mom-daughter",
    keywords: ["daughter", "crazy daughter", "mom made", "mother daughter"],
    elements: [
      { id: "person-woman-1", category: "person", label: "woman", confidence: 0.93, customizable: true, group: "character_1" },
      { id: "person-girl-1", category: "person", label: "girl", confidence: 0.90, customizable: true, group: "character_2" },
      { id: "text-slogan-1", category: "text", label: "Text", confidence: 0.99, customizable: true, group: "text_1" },
    ],
  },
  // ── CHRISTMAS / HOLIDAY ────────────────────────────────────────────────────
  {
    name: "christmas",
    keywords: ["christmas", "xmas", "holiday", "santa", "snowman", "reindeer"],
    elements: [
      { id: "person-woman-1", category: "person", label: "woman", confidence: 0.88, customizable: true, group: "character_1" },
      { id: "object-snowman-1", category: "object", label: "snowman", confidence: 0.92, customizable: true, group: "object_1" },
      { id: "object-tree-1", category: "object", label: "tree", confidence: 0.85, customizable: false, group: undefined },
      { id: "text-slogan-1", category: "text", label: "Text", confidence: 0.99, customizable: true, group: "text_1" },
    ],
  },
  // ── NURSE / DOCTOR ─────────────────────────────────────────────────────────
  {
    name: "nurse",
    keywords: ["nurse", "doctor", "medical", "healthcare", "hospital"],
    elements: [
      { id: "person-woman-1", category: "person", label: "woman", confidence: 0.94, customizable: true, group: "character_1" },
      { id: "text-slogan-1", category: "text", label: "Text", confidence: 0.99, customizable: true, group: "text_1" },
    ],
  },
  // ── TEACHER ────────────────────────────────────────────────────────────────
  {
    name: "teacher",
    keywords: ["teacher", "school", "classroom", "student"],
    elements: [
      { id: "person-woman-1", category: "person", label: "woman", confidence: 0.92, customizable: true, group: "character_1" },
      { id: "object-flower-1", category: "object", label: "flower", confidence: 0.80, customizable: true, group: "object_1" },
      { id: "text-slogan-1", category: "text", label: "Text", confidence: 0.99, customizable: true, group: "text_1" },
    ],
  },
  // ── FISHING / HUNTING ──────────────────────────────────────────────────────
  {
    name: "fishing",
    keywords: ["fishing", "fisher", "anglers", "hunt", "hunter", "outdoors"],
    elements: [
      { id: "person-man-1", category: "person", label: "man", confidence: 0.93, customizable: true, group: "character_1" },
      { id: "text-slogan-1", category: "text", label: "Text", confidence: 0.99, customizable: true, group: "text_1" },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// SCENARIO MATCHING
// ─────────────────────────────────────────────────────────────────────────────

function normalizeForMatch(input: string): string {
  return input
    .toLowerCase()
    .replace(/[_\-+.]/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function scoreScenario(normalized: string, scenario: MockScenario): number {
  let score = 0;
  for (const keyword of scenario.keywords) {
    const normalizedKeyword = normalizeForMatch(keyword);
    if (normalized.includes(normalizedKeyword)) {
      // Longer keyword match = higher specificity = higher score
      score += normalizedKeyword.length;
    }
  }
  return score;
}

function pickBestScenario(fileName: string): MockScenario | null {
  const normalized = normalizeForMatch(fileName);
  let bestScenario: MockScenario | null = null;
  let bestScore = 0;

  for (const scenario of MOCK_SCENARIOS) {
    const score = scoreScenario(normalized, scenario);
    if (score > bestScore) {
      bestScore = score;
      bestScenario = scenario;
    }
  }

  return bestScore > 0 ? bestScenario : null;
}

// ─────────────────────────────────────────────────────────────────────────────
// IMAGE METADATA ANALYSIS (no canvas needed — runs in Node.js)
// ─────────────────────────────────────────────────────────────────────────────

type ImageMeta = {
  mimeType: string;
  estimatedByteSize: number;
};

function parseImageMeta(dataUrl: string): ImageMeta {
  const headerMatch = /^data:([^;]+);base64,/.exec(dataUrl);
  const mimeType = headerMatch?.[1] ?? "image/unknown";
  const base64Body = dataUrl.slice((headerMatch?.[0]?.length ?? 0));
  const estimatedByteSize = Math.round((base64Body.length * 3) / 4);
  return { mimeType, estimatedByteSize };
}

/**
 * Deduplicates elements so that identical category+label combos get counted
 * (for quantity simulation) rather than creating literal duplicates in the UI.
 */
function deduplicateElements(elements: ArtworkElement[]): ArtworkElement[] {
  const seen = new Map<string, ArtworkElement>();
  for (const element of elements) {
    const key = `${element.category}:${element.label.toLowerCase()}`;
    const existing = seen.get(key);
    if (!existing || element.confidence > existing.confidence) {
      seen.set(key, element);
    }
  }
  return Array.from(seen.values());
}

// ─────────────────────────────────────────────────────────────────────────────
// BBOX GENERATOR
// ─────────────────────────────────────────────────────────────────────────────

const BBOX_PRESETS = [
  { x: 0.05, y: 0.05, width: 0.25, height: 0.40 },
  { x: 0.25, y: 0.45, width: 0.18, height: 0.28 },
  { x: 0.48, y: 0.45, width: 0.18, height: 0.28 },
  { x: 0.68, y: 0.45, width: 0.18, height: 0.28 },
  { x: 0.05, y: 0.72, width: 0.85, height: 0.22 },
  { x: 0.55, y: 0.05, width: 0.40, height: 0.35 },
  { x: 0.10, y: 0.30, width: 0.20, height: 0.30 },
];

function assignBboxes(elements: Omit<ArtworkElement, "bbox">[]): ArtworkElement[] {
  return elements.map((element, index) => ({
    ...element,
    bbox: BBOX_PRESETS[index % BBOX_PRESETS.length] ?? { x: 0.1, y: 0.1, width: 0.2, height: 0.2 },
  }));
}

// ─────────────────────────────────────────────────────────────────────────────
// SMART MOCK BUILDER
// ─────────────────────────────────────────────────────────────────────────────

function buildSmartMockElements(fileName: string, dataUrl: string): ArtworkElement[] {
  const meta = parseImageMeta(dataUrl);

  // 1. Try scenario-based matching first (highest quality result)
  const scenario = pickBestScenario(fileName);
  if (scenario) {
    return assignBboxes(scenario.elements).slice(0, 20);
  }

  // 2. Fall back to filename-keyword mock (existing logic)
  const fallback = buildMockArtworkElements(fileName, dataUrl);

  // 3. Post-process: replace "person_unknown" with a reasonable default
  return fallback.map((element) => {
    if (element.label === "person_unknown") {
      const likelyWoman = meta.estimatedByteSize > 200_000;
      return { ...element, label: likelyWoman ? "woman" : "man", confidence: 0.72 };
    }
    return element;
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// OPENAI VISION (used when OPENAI_API_KEY is present)
// ─────────────────────────────────────────────────────────────────────────────

type OpenAIChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string | Array<{ type?: string; text?: string }>;
    };
  }>;
};

const ANALYSIS_SCHEMA = {
  name: "artwork_elements",
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      elements: {
        type: "array",
        maxItems: 20,
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            id: { type: "string" },
            category: { type: "string", enum: ["person", "animal", "text", "object"] },
            label: { type: "string" },
            confidence: { type: "number", minimum: 0, maximum: 1 },
            bbox: {
              type: "object",
              additionalProperties: false,
              properties: {
                x: { type: "number", minimum: 0, maximum: 1 },
                y: { type: "number", minimum: 0, maximum: 1 },
                width: { type: "number", minimum: 0, maximum: 1 },
                height: { type: "number", minimum: 0, maximum: 1 },
              },
              required: ["x", "y", "width", "height"],
            },
            customizable: { type: "boolean" },
            group: { type: "string" },
          },
          required: ["id", "category", "label", "confidence", "bbox", "customizable"],
        },
      },
    },
    required: ["elements"],
  },
} as const;

function extractMessageText(payload: OpenAIChatCompletionResponse) {
  const content = payload.choices?.[0]?.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((item) => (item?.type === "text" && typeof item.text === "string" ? item.text : ""))
      .filter(Boolean)
      .join("\n");
  }
  return "";
}

function extractJsonObject(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return null;
  try { return JSON.parse(trimmed) as unknown; } catch { /* noop */ }
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  if (fenced) {
    try { return JSON.parse(fenced) as unknown; } catch { /* noop */ }
  }
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try { return JSON.parse(trimmed.slice(start, end + 1)) as unknown; } catch { return null; }
  }
  return null;
}

function isArtworkElement(value: unknown): value is ArtworkElement {
  if (!value || typeof value !== "object") return false;
  const el = value as Partial<ArtworkElement>;
  return (
    typeof el.id === "string" &&
    typeof el.category === "string" &&
    typeof el.label === "string" &&
    typeof el.confidence === "number" &&
    typeof el.customizable === "boolean" &&
    !!el.bbox &&
    typeof el.bbox.x === "number" &&
    typeof el.bbox.y === "number" &&
    typeof el.bbox.width === "number" &&
    typeof el.bbox.height === "number"
  );
}

function parseElementsFromText(text: string) {
  const json = extractJsonObject(text);
  if (!json || typeof json !== "object") return null;
  const payload = json as { elements?: unknown[] };
  if (!Array.isArray(payload.elements)) return null;
  const elements = payload.elements.filter((item) => isArtworkElement(item)).slice(0, 20);
  return elements.length === 0 ? null : elements;
}

// ─────────────────────────────────────────────────────────────────────────────
// OpenAI call with 55-second timeout and retry support
// ─────────────────────────────────────────────────────────────────────────────

const OPENAI_TIMEOUT_MS = 55_000; // 55 seconds — leave headroom for the 60s route limit
const MAX_RETRIES = 2;

async function callOpenAI(input: {
  apiKey: string;
  model: string;
  fileName: string;
  dataUrl: string;
  withSchema: boolean;
  timeoutMs?: number;
}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), input.timeoutMs ?? OPENAI_TIMEOUT_MS);

  try {
    const body: Record<string, unknown> = {
      model: input.model,
      temperature: 0,
      max_tokens: 4096,
      messages: [
        { role: "system", content: ARTWORK_ANALYSIS_SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analyze this artwork "${input.fileName}" carefully. Look at EVERY element in the image — every person (man, woman, boy, girl), every animal (dog, cat, etc.), every text, and every notable object. Return JSON only.`,
            },
            {
              type: "image_url",
              image_url: {
                url: input.dataUrl,
                detail: "high",
              },
            },
          ],
        },
      ],
    };
    if (input.withSchema) {
      body.response_format = { type: "json_schema", json_schema: ANALYSIS_SCHEMA };
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${input.apiKey}` },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "");
      throw new Error(`OpenAI (${response.status}): ${errorBody}`);
    }

    const payload = (await response.json()) as OpenAIChatCompletionResponse;
    const elements = parseElementsFromText(extractMessageText(payload));
    if (!elements) throw new Error("Unable to parse model output");
    return elements;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function analyzeWithVisionModel(fileName: string, dataUrl: string): Promise<ArtworkElement[]> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY not set");

  const model = process.env.OPENAI_VISION_MODEL ?? "gpt-4.1-mini";

  // Attempt 1: with structured output schema
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      console.log(`[artwork/analyze] Attempt ${attempt}/${MAX_RETRIES} — model=${model}, schema=true`);
      const elements = await callOpenAI({
        apiKey,
        model,
        fileName,
        dataUrl,
        withSchema: true,
        timeoutMs: OPENAI_TIMEOUT_MS,
      });
      console.log(`[artwork/analyze] ✅ Success on attempt ${attempt} — ${elements.length} elements detected`);
      return elements;
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      console.warn(`[artwork/analyze] Attempt ${attempt} failed:`, errorMsg);

      if (attempt === MAX_RETRIES) {
        // Last resort: try without schema constraint
        console.log("[artwork/analyze] Final attempt without schema...");
        try {
          const elements = await callOpenAI({
            apiKey,
            model,
            fileName,
            dataUrl,
            withSchema: false,
            timeoutMs: OPENAI_TIMEOUT_MS,
          });
          console.log(`[artwork/analyze] ✅ Success without schema — ${elements.length} elements`);
          return elements;
        } catch (finalError) {
          const finalMsg = finalError instanceof Error ? finalError.message : "Unknown";
          throw new Error(`All ${MAX_RETRIES + 1} attempts failed. Last: ${finalMsg}`);
        }
      }

      // Wait briefly before retrying
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  throw new Error("Unreachable");
}

// ─────────────────────────────────────────────────────────────────────────────
// ROUTE HANDLER
// ─────────────────────────────────────────────────────────────────────────────

export async function POST(request: Request) {
  let payload: AnalyzeRequest;
  try {
    payload = (await request.json()) as AnalyzeRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const fileName = payload.fileName?.trim() ?? "";
  const dataUrl = payload.dataUrl?.trim() ?? "";

  if (!fileName || !dataUrl) {
    return NextResponse.json({ error: "fileName and dataUrl are required" }, { status: 400 });
  }

  // Forced mock mode (e.g. MOCK_ANALYSIS_ONLY=true in .env.local)
  if (process.env.MOCK_ANALYSIS_ONLY === "true") {
    const response: ArtworkAnalysisResponse = {
      elements: buildSmartMockElements(fileName, dataUrl),
      source: "mock",
      reason: "MOCK_ANALYSIS_ONLY=true",
    };
    return NextResponse.json(response);
  }

  // Try real OpenAI vision if key is available
  if (process.env.OPENAI_API_KEY) {
    try {
      console.log(`[artwork/analyze] Starting OpenAI vision analysis for "${fileName}"`);
      const startTime = Date.now();
      const elements = await analyzeWithVisionModel(fileName, dataUrl);
      const durationMs = Date.now() - startTime;
      console.log(`[artwork/analyze] ✅ OpenAI analysis completed in ${(durationMs / 1000).toFixed(1)}s — ${elements.length} elements`);

      const response: ArtworkAnalysisResponse = { elements, source: "openai" };
      return NextResponse.json(response);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Unknown OpenAI error";
      console.warn("[artwork/analyze] ❌ OpenAI failed, falling back to smart mock:", reason);
      // Fall through to smart mock below
    }
  } else {
    console.warn("[artwork/analyze] ⚠️ No OPENAI_API_KEY — using mock analysis (filename-based only)");
  }

  // Smart mock — covers most POD artwork themes without an API key
  const response: ArtworkAnalysisResponse = {
    elements: buildSmartMockElements(fileName, dataUrl),
    source: "mock",
    reason: process.env.OPENAI_API_KEY
      ? "OpenAI call failed — smart mock used"
      : "No OPENAI_API_KEY configured — smart mock used. Add your key to .env.local for real image analysis.",
  };
  return NextResponse.json(response);
}
