export const STEP_1_STORAGE_KEY = "campaign-upload-artwork";
export const ANALYSIS_STORAGE_KEY = "campaign-artwork-analysis-v2";
export const SELECTED_OPTIONS_STORAGE_KEY = "campaign-selected-options";
export const PERSONALIZATION_LIMITS_STORAGE_KEY = "campaign-personalization-limits";

export type DetectedCategory = "person" | "animal" | "object" | "text";

export type ArtworkElement = {
  id: string;
  category: DetectedCategory;
  label: string;
  confidence: number;
  bbox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  customizable: boolean;
  group?: string;
};

export type ArtworkAnalysisResponse = {
  elements: ArtworkElement[];
  source?: "openai" | "mock";
  reason?: string;
};

export type DetectedValue = {
  id: string;
  label: string;
  pluralLabel: string;
  category: DetectedCategory;
  previewEnabled: boolean;
  confidence: number;
};

export type ArtworkAnalysis = {
  elements: ArtworkElement[];
  rawJson: string;
  values: DetectedValue[];
  categories: Record<DetectedCategory, DetectedValue[]>;
  analyzedAt: string;
  summary: string;
  source: "openai" | "mock";
  reason?: string;
};

type Candidate = {
  label: string;
  keywords: string[];
  customizable: boolean;
};

const CATEGORY_ORDER: DetectedCategory[] = ["person", "animal", "object", "text"];

const PERSON_CANDIDATES: Candidate[] = [
  { label: "man", keywords: ["man", "male", "dad", "father", "guy", "ong", "nam", "trai"], customizable: true },
  { label: "woman", keywords: ["woman", "female", "mom", "mother", "lady", "nu", "gai", "me", "ba"], customizable: true },
  { label: "boy", keywords: ["boy", "kid-boy", "be trai"], customizable: true },
  { label: "girl", keywords: ["girl", "kid-girl", "be gai"], customizable: true },
  { label: "baby", keywords: ["baby", "infant", "newborn", "em be"], customizable: true },
  { label: "elderly_man", keywords: ["elderly-man", "old-man", "oldman", "grandpa", "ong gia"], customizable: true },
  { label: "elderly_woman", keywords: ["elderly-woman", "old-woman", "oldwoman", "grandma", "ba gia"], customizable: true },
];

const ANIMAL_CANDIDATES: Candidate[] = [
  { label: "dog", keywords: ["dog", "puppy", "cho"], customizable: true },
  { label: "cat", keywords: ["cat", "kitten", "meo"], customizable: true },
  { label: "pig", keywords: ["pig", "heo", "lon"], customizable: true },
  { label: "rabbit", keywords: ["rabbit", "bunny", "tho"], customizable: true },
  { label: "bird", keywords: ["bird", "chim"], customizable: true },
];

const OTHER_ANIMAL_KEYWORDS = [
  "horse",
  "cow",
  "bear",
  "fox",
  "lion",
  "tiger",
  "deer",
  "duck",
  "goose",
  "wolf",
  "sheep",
  "goat",
];

const OBJECT_CANDIDATES: Candidate[] = [
  { label: "flower", keywords: ["flower", "hoa", "rose", "tulip", "bouquet"], customizable: true },
  { label: "tree", keywords: ["tree", "cay", "pine"], customizable: true },
  { label: "house", keywords: ["house", "home", "building", "nha"], customizable: true },
  { label: "snowman", keywords: ["snowman", "snow-man", "nguoi tuyet"], customizable: true },
  { label: "grass", keywords: ["grass", "co"], customizable: false },
  { label: "background", keywords: ["background", "texture", "pattern"], customizable: false },
];

const TEXT_KEYWORDS = ["text", "quote", "slogan", "message", "typography", "name", "title", "word", "chu"];

const IRREGULAR_PLURALS: Record<string, string> = {
  Man: "Men",
  Woman: "Women",
  Boy: "Boys",
  Girl: "Girls",
  Baby: "Babies",
  "Elderly man": "Elderly men",
  "Elderly woman": "Elderly women",
  "Person unknown": "People",
  Dog: "Dogs",
  Cat: "Cats",
  Pig: "Pigs",
  Rabbit: "Rabbits",
  Bird: "Birds",
  Text: "Texts",
  Grass: "Grasses",
};

export const ARTWORK_ANALYSIS_SYSTEM_PROMPT = `You are an AI system for analyzing artwork images used in print-on-demand (POD) personalized campaigns.

CRITICAL: These artworks are often cartoon/illustration style — NOT photographs. People and animals may be drawn, stylized, or chibi-style. You MUST still detect them.

Your task:
Given an input image, detect and classify ALL customizable elements inside the artwork.

You MUST follow these rules strictly:

-----------------------
1. OBJECT CATEGORIES
-----------------------
Classify detected elements into these 4 main categories:

1. "person"
   - Detect ALL human characters (including cartoon, chibi, illustration, or stylized)
   - Classify each into:
     - man (adult male)
     - woman (adult female)
     - boy (young male)
     - girl (young female)
     - baby (infant)
     - elderly_man (older male)
     - elderly_woman (older female)
   - If gender/age is unclear, use: "person_unknown"
   - IMPORTANT: Count each individual person separately. If there are 2 men, list 2 man elements.

2. "animal"
   - Detect ALL animals (including cartoon, stylized, illustrated)
   - Classify specifically:
     - dog
     - cat
     - pig
     - rabbit
     - bird
     - other (if not in list, specify exact animal name in label)
   - IMPORTANT: Count each individual animal separately. If there are 3 dogs, list 3 dog elements.

3. "text"
   - Extract ALL visible text in the image
   - Split text into logical editable segments (not entire paragraph)
   - Keep original casing

4. "object"
   - Everything NOT in person/animal/text
   - Examples:
     - tree
     - flower
     - house
     - snowman
     - background elements
   - Use meaningful labels (not generic like "object_1")

-----------------------
2. OUTPUT FORMAT (STRICT JSON)
-----------------------

Return ONLY valid JSON. No explanation.

Schema:

{
  "elements": [
    {
      "id": "unique_id",
      "category": "person | animal | text | object",
      "label": "specific label (e.g. dog, woman, flower)",
      "confidence": 0.0-1.0,
      "bbox": {
        "x": 0-1,
        "y": 0-1,
        "width": 0-1,
        "height": 0-1
      },
      "customizable": true/false,
      "group": "optional grouping key (e.g. character_1, pet_1, text_1)"
    }
  ]
}

-----------------------
3. CUSTOMIZATION RULES
-----------------------

Mark "customizable": true ONLY if:
- Person characters (face, body, outfit)
- Animals (pet characters)
- Text (always customizable)
- Key objects that users may want to change (e.g. snowman, flower bouquet)

Mark "customizable": false if:
- Background textures
- Decorative patterns
- Non-important elements

-----------------------
4. GROUPING LOGIC
-----------------------

- Group related elements:
  - A person with accessories -> same group
  - A pet with name text -> same group
- Example:
  - dog + "Max" text -> group: "pet_1"

-----------------------
5. IMPORTANT CONSTRAINTS
-----------------------

- Do NOT hallucinate objects
- Do NOT return empty list unless truly nothing detected
- Do NOT skip any visible person or animal — even if cartoon/illustration style
- Look carefully at the ENTIRE image, including corners and edges
- Keep output concise but complete
- Maximum 20 elements

-----------------------
6. GOAL
-----------------------

The output will be used to generate UI options like:
[Man] [Woman] [Dog] [Cat] [Text] [Add custom]

So labels must be clean, human-readable, and reusable.

Now analyze the image thoroughly and return JSON.`;

function normalizeText(input: string) {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[_-]+/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hashString(input: string) {
  let hash = 0;
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

function slugify(input: string) {
  return normalizeText(input).replace(/\s+/g, "-");
}

function toTitleLabel(label: string) {
  return label
    .split("_")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

function toPluralLabel(label: string) {
  const irregular = IRREGULAR_PLURALS[label];
  if (irregular) {
    return irregular;
  }
  if (label.endsWith("y")) {
    return `${label.slice(0, -1)}ies`;
  }
  if (label.endsWith("s")) {
    return `${label}es`;
  }
  return `${label}s`;
}

function createBbox(seed: number, index: number) {
  const localSeed = hashString(`${seed}-${index}`);
  const width = clamp01(0.16 + ((localSeed % 11) * 0.015));
  const height = clamp01(0.16 + (((localSeed >> 3) % 11) * 0.015));
  const maxX = Math.max(0.02, 1 - width - 0.02);
  const maxY = Math.max(0.02, 1 - height - 0.02);
  const x = ((localSeed >> 5) % 1000) / 1000;
  const y = ((localSeed >> 9) % 1000) / 1000;

  return {
    x: clamp01(Math.min(maxX, 0.02 + x * maxX)),
    y: clamp01(Math.min(maxY, 0.02 + y * maxY)),
    width: clamp01(width),
    height: clamp01(height),
  };
}

function extractBaseName(fileName: string) {
  const cleaned = fileName.trim();
  if (!cleaned) {
    return "artwork";
  }
  const dotIndex = cleaned.lastIndexOf(".");
  if (dotIndex <= 0) {
    return cleaned;
  }
  return cleaned.slice(0, dotIndex);
}

function extractTextSegments(baseName: string) {
  let decoded = baseName;
  try {
    decoded = decodeURIComponent(baseName);
  } catch {
    decoded = baseName;
  }
  decoded = decoded.replace(/\+/g, " ");
  const segments: string[] = [];
  const quotedPattern = /"([^"]{1,40})"|'([^']{1,40})'/g;
  let match = quotedPattern.exec(decoded);
  while (match) {
    const value = (match[1] ?? match[2] ?? "").trim();
    if (value.length > 0) {
      segments.push(value);
    }
    match = quotedPattern.exec(decoded);
  }

  const underscoreSegments = decoded
    .split("__")
    .map((part) => part.trim())
    .filter((part) => part.length >= 3 && /\s/.test(part));

  return [...segments, ...underscoreSegments]
    .map((segment) => segment.replace(/\s+/g, " ").trim())
    .filter((segment, index, all) => all.findIndex((item) => item.toLowerCase() === segment.toLowerCase()) === index)
    .slice(0, 4);
}

function findKeywordMatch(text: string, tokenSet: Set<string>, keywords: string[]) {
  return keywords.some((keyword) => {
    const normalizedKeyword = normalizeText(keyword);
    if (!normalizedKeyword) {
      return false;
    }
    return text.includes(normalizedKeyword) || tokenSet.has(normalizedKeyword);
  });
}

function pushElement(
  elements: ArtworkElement[],
  dedupe: Set<string>,
  seed: number,
  category: DetectedCategory,
  label: string,
  confidence: number,
  customizable: boolean,
) {
  const safeLabel = label.trim();
  if (!safeLabel) {
    return;
  }
  const key = `${category}:${safeLabel.toLowerCase()}`;
  if (dedupe.has(key) || elements.length >= 20) {
    return;
  }

  const index = elements.length;
  dedupe.add(key);
  elements.push({
    id: `${category}-${slugify(safeLabel)}-${index + 1}`,
    category,
    label: safeLabel,
    confidence: clamp01(confidence),
    bbox: createBbox(seed, index),
    customizable,
  });
}

function sanitizeElement(element: ArtworkElement, index: number): ArtworkElement {
  const category: DetectedCategory = CATEGORY_ORDER.includes(element.category) ? element.category : "object";
  const label = (element.label ?? "").trim() || `element_${index + 1}`;
  const id = (element.id ?? "").trim() || `${category}-${slugify(label)}-${index + 1}`;
  const bbox = {
    x: clamp01(element.bbox?.x ?? 0),
    y: clamp01(element.bbox?.y ?? 0),
    width: clamp01(element.bbox?.width ?? 0),
    height: clamp01(element.bbox?.height ?? 0),
  };

  return {
    id,
    category,
    label,
    confidence: clamp01(element.confidence ?? 0),
    bbox,
    customizable: Boolean(element.customizable),
    group: element.group?.trim() || undefined,
  };
}

function applyGrouping(elements: ArtworkElement[]) {
  let characterIndex = 0;
  let petIndex = 0;
  let objectIndex = 0;
  let textIndex = 0;

  const hasSinglePet = elements.filter((item) => item.category === "animal" && item.customizable).length === 1;
  const hasSingleCharacter = elements.filter((item) => item.category === "person" && item.customizable).length === 1;

  return elements.map((element) => {
    if (!element.customizable) {
      return element;
    }

    if (element.category === "person") {
      characterIndex += 1;
      return { ...element, group: `character_${characterIndex}` };
    }

    if (element.category === "animal") {
      petIndex += 1;
      return { ...element, group: `pet_${petIndex}` };
    }

    if (element.category === "object") {
      objectIndex += 1;
      return { ...element, group: `object_${objectIndex}` };
    }

    textIndex += 1;
    if (hasSinglePet) {
      return { ...element, group: "pet_1" };
    }
    if (!hasSinglePet && hasSingleCharacter) {
      return { ...element, group: "character_1" };
    }
    return { ...element, group: `text_${textIndex}` };
  });
}

export function buildMockArtworkElements(fileName: string, dataUrl: string): ArtworkElement[] {
  const baseName = extractBaseName(fileName);
  const normalizedName = normalizeText(baseName);
  const tokens = normalizedName.split(" ").filter(Boolean);
  const tokenSet = new Set(tokens);
  const seed = hashString(`${baseName}:${dataUrl.length}`);

  const elements: ArtworkElement[] = [];
  const dedupe = new Set<string>();

  PERSON_CANDIDATES.forEach((candidate, index) => {
    if (findKeywordMatch(normalizedName, tokenSet, candidate.keywords)) {
      pushElement(elements, dedupe, seed + index, "person", candidate.label, 0.93, candidate.customizable);
    }
  });

  ANIMAL_CANDIDATES.forEach((candidate, index) => {
    if (findKeywordMatch(normalizedName, tokenSet, candidate.keywords)) {
      pushElement(elements, dedupe, seed + 100 + index, "animal", candidate.label, 0.92, candidate.customizable);
    }
  });

  OTHER_ANIMAL_KEYWORDS.forEach((label, index) => {
    if (tokenSet.has(label)) {
      pushElement(elements, dedupe, seed + 200 + index, "animal", label, 0.83, true);
    }
  });

  OBJECT_CANDIDATES.forEach((candidate, index) => {
    if (findKeywordMatch(normalizedName, tokenSet, candidate.keywords)) {
      pushElement(elements, dedupe, seed + 300 + index, "object", candidate.label, 0.86, candidate.customizable);
    }
  });

  // Text is present in virtually all POD artworks — always add it.
  // If the filename encodes readable text segments (e.g. quoted phrases), use those.
  // Otherwise fall back to the generic "Text" label.
  const textSegments = extractTextSegments(baseName);
  if (textSegments.length > 0) {
    textSegments.slice(0, 4).forEach((segment, index) => {
      pushElement(elements, dedupe, seed + 400 + index, "text", segment, 0.9, true);
    });
  } else {
    // Always guarantee at least one Text option regardless of filename content.
    pushElement(elements, dedupe, seed + 400, "text", "Text", 0.88, true);
  }

  if (elements.length === 0) {
    // Default mock set when we cannot infer anything from filename.
    pushElement(elements, dedupe, seed + 510, "person", "woman", 0.55, true);
    pushElement(elements, dedupe, seed + 511, "animal", "dog", 0.54, true);
    pushElement(elements, dedupe, seed + 512, "text", "Text", 0.56, true);
    return applyGrouping(elements).slice(0, 20);
  }

  const hasPerson = elements.some((element) => element.category === "person");
  if (!hasPerson) {
    // Guess gender from context keywords — avoid generic "person_unknown"
    const hasDadSignal = ["dad", "father", "grandpa", "grandfather", "husband", "son", "brother", "boy", "man"].some(
      (kw) => normalizedName.includes(kw),
    );
    const hasMomSignal = ["mom", "mother", "grandma", "grandmother", "wife", "daughter", "sister", "girl", "woman"].some(
      (kw) => normalizedName.includes(kw),
    );
    const guessedLabel = hasDadSignal ? "man" : hasMomSignal ? "woman" : "woman";
    pushElement(elements, dedupe, seed + 501, "person", guessedLabel, 0.72, true);
  }

  return applyGrouping(elements).slice(0, 20);
}

function toDetectedValues(elements: ArtworkElement[]) {
  const optionMap = new Map<string, DetectedValue>();

  elements
    .filter((element) => element.customizable)
    .forEach((element) => {
      const label = element.category === "text" ? "Text" : toTitleLabel(element.label);
      const key = `${element.category}:${label.toLowerCase()}`;
      const existing = optionMap.get(key);

      const nextValue: DetectedValue = {
        id: `${element.category}-${slugify(label)}`,
        label,
        pluralLabel: toPluralLabel(label),
        category: element.category,
        previewEnabled: element.category !== "text",
        confidence: existing ? Math.max(existing.confidence, element.confidence) : element.confidence,
      };

      optionMap.set(key, nextValue);
    });

  const values = Array.from(optionMap.values()).sort((left, right) => {
    const leftCategoryIndex = CATEGORY_ORDER.indexOf(left.category);
    const rightCategoryIndex = CATEGORY_ORDER.indexOf(right.category);
    if (leftCategoryIndex !== rightCategoryIndex) {
      return leftCategoryIndex - rightCategoryIndex;
    }
    return left.label.localeCompare(right.label);
  });

  if (values.length > 0) {
    return values;
  }

  return defaultDetectedValues;
}

export function createArtworkAnalysisFromElements(
  inputElements: ArtworkElement[],
  metadata?: { source?: "openai" | "mock"; reason?: string },
): ArtworkAnalysis {
  const elements = inputElements.slice(0, 20).map((element, index) => sanitizeElement(element, index));
  const response: ArtworkAnalysisResponse = {
    elements,
    source: metadata?.source,
    reason: metadata?.reason,
  };
  const rawJson = JSON.stringify(response);
  const values = toDetectedValues(elements);

  const categories: Record<DetectedCategory, DetectedValue[]> = {
    person: values.filter((value) => value.category === "person"),
    animal: values.filter((value) => value.category === "animal"),
    object: values.filter((value) => value.category === "object"),
    text: values.filter((value) => value.category === "text"),
  };

  return {
    elements,
    rawJson,
    values,
    categories,
    analyzedAt: new Date().toISOString(),
    summary: `Detected ${elements.length} element(s), ${values.length} customizable option(s)`,
    source: metadata?.source ?? "mock",
    reason: metadata?.reason,
  };
}

export const defaultDetectedValues: DetectedValue[] = [
  {
    id: "person-woman",
    label: "Woman",
    pluralLabel: "Women",
    category: "person",
    previewEnabled: true,
    confidence: 0.61,
  },
  {
    id: "animal-dog",
    label: "Dog",
    pluralLabel: "Dogs",
    category: "animal",
    previewEnabled: true,
    confidence: 0.61,
  },
  {
    id: "text-text",
    label: "Text",
    pluralLabel: "Texts",
    category: "text",
    previewEnabled: false,
    confidence: 0.61,
  },
];

export function analyzeArtworkForCustomization(input: {
  fileName: string;
  dataUrl: string;
}) {
  // 60-second timeout — OpenAI Vision analysis can take 10-30s for complex artwork
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60_000);

  return fetch("/api/artwork/analyze", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fileName: input.fileName,
      dataUrl: input.dataUrl,
    }),
    signal: controller.signal,
  })
    .then(async (response) => {
      clearTimeout(timeoutId);
      if (!response.ok) {
        throw new Error(`Artwork analyze failed: ${response.status}`);
      }
      const payload = (await response.json()) as ArtworkAnalysisResponse;
      if (!payload || !Array.isArray(payload.elements)) {
        throw new Error("Invalid analysis response");
      }
      return createArtworkAnalysisFromElements(payload.elements, {
        source: payload.source ?? "mock",
        reason: payload.reason,
      });
    })
    .catch(() => {
      clearTimeout(timeoutId);
      const fallbackElements = buildMockArtworkElements(input.fileName, input.dataUrl);
      return createArtworkAnalysisFromElements(fallbackElements, {
        source: "mock",
        reason: "Fetch /api/artwork/analyze failed or timed out",
      });
    });
}
