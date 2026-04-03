import { NextResponse } from "next/server";
import {
  ARTWORK_ANALYSIS_SYSTEM_PROMPT,
  buildMockArtworkElements,
  type ArtworkAnalysisResponse,
  type ArtworkElement,
} from "@/lib/artwork-analysis";

type AnalyzeRequest = {
  fileName?: string;
  dataUrl?: string;
};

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
  if (typeof content === "string") {
    return content;
  }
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
  if (!trimmed) {
    return null;
  }

  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    // noop
  }

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  if (fenced) {
    try {
      return JSON.parse(fenced) as unknown;
    } catch {
      // noop
    }
  }

  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start >= 0 && end > start) {
    const snippet = trimmed.slice(start, end + 1);
    try {
      return JSON.parse(snippet) as unknown;
    } catch {
      return null;
    }
  }

  return null;
}

function isArtworkElement(value: unknown): value is ArtworkElement {
  if (!value || typeof value !== "object") {
    return false;
  }
  const element = value as Partial<ArtworkElement>;
  return (
    typeof element.id === "string" &&
    typeof element.category === "string" &&
    typeof element.label === "string" &&
    typeof element.confidence === "number" &&
    typeof element.customizable === "boolean" &&
    !!element.bbox &&
    typeof element.bbox.x === "number" &&
    typeof element.bbox.y === "number" &&
    typeof element.bbox.width === "number" &&
    typeof element.bbox.height === "number"
  );
}

function parseElementsFromText(text: string) {
  const json = extractJsonObject(text);
  if (!json || typeof json !== "object") {
    return null;
  }
  const payload = json as { elements?: unknown[] };
  if (!Array.isArray(payload.elements)) {
    return null;
  }
  const elements = payload.elements.filter((item) => isArtworkElement(item)).slice(0, 20);
  if (elements.length === 0) {
    return null;
  }
  return elements;
}

async function callOpenAIAnalyze(input: {
  apiKey: string;
  model: string;
  fileName: string;
  dataUrl: string;
  withSchema: boolean;
}) {
  const body: Record<string, unknown> = {
    model: input.model,
    temperature: 0,
    messages: [
      {
        role: "system",
        content: ARTWORK_ANALYSIS_SYSTEM_PROMPT,
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `Analyze this artwork "${input.fileName}" and return JSON only.`,
          },
          {
            type: "image_url",
            image_url: {
              url: input.dataUrl,
            },
          },
        ],
      },
    ],
  };

  if (input.withSchema) {
    body.response_format = {
      type: "json_schema",
      json_schema: ANALYSIS_SCHEMA,
    };
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${input.apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI request failed (${response.status}): ${errorText}`);
  }

  const payload = (await response.json()) as OpenAIChatCompletionResponse;
  const messageText = extractMessageText(payload);
  const elements = parseElementsFromText(messageText);
  if (!elements) {
    throw new Error("Unable to parse model JSON output");
  }
  return elements;
}

async function analyzeWithVisionModel(fileName: string, dataUrl: string) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is missing");
  }

  const model = process.env.OPENAI_VISION_MODEL || "gpt-4.1-mini";

  try {
    return await callOpenAIAnalyze({
      apiKey,
      model,
      fileName,
      dataUrl,
      withSchema: true,
    });
  } catch {
    return callOpenAIAnalyze({
      apiKey,
      model,
      fileName,
      dataUrl,
      withSchema: false,
    });
  }
}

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

  if (process.env.MOCK_ANALYSIS_ONLY === "true") {
    const response: ArtworkAnalysisResponse = {
      elements: buildMockArtworkElements(fileName, dataUrl),
      source: "mock",
      reason: "MOCK_ANALYSIS_ONLY=true",
    };
    return NextResponse.json(response);
  }

  try {
    const elements = await analyzeWithVisionModel(fileName, dataUrl);
    const response: ArtworkAnalysisResponse = {
      elements,
      source: "openai",
    };
    return NextResponse.json(response);
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown analyze error";
    const response: ArtworkAnalysisResponse = {
      elements: buildMockArtworkElements(fileName, dataUrl),
      source: "mock",
      reason,
    };
    return NextResponse.json(response);
  }
}
