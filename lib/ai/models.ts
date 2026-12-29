// Note: claude-sonnet-4.6 via the AIBERM gateway is broken — it streams only
// reasoning tokens and never emits answer text. Sonnet 4.5 works reliably.
export const DEFAULT_CHAT_MODEL = "anthropic/claude-sonnet-4.5";

export type ModelCapabilities = {
  tools: boolean;
  vision: boolean;
  reasoning: boolean;
};

export type ChatModel = {
  id: string;
  name: string;
  provider: string;
  description: string;
  capabilities: ModelCapabilities;
  gatewayOrder?: string[];
  reasoningEffort?: "none" | "minimal" | "low" | "medium" | "high";
};

// All ids are AIBERM gateway model slugs (https://aiberm.com/v1/models).
export const chatModels: ChatModel[] = [
  {
    id: "anthropic/claude-sonnet-4.5",
    name: "Claude Sonnet 4.5",
    provider: "anthropic",
    description:
      "Anthropic flagship — strong at code, HTML and long-form writing",
    capabilities: { tools: true, vision: true, reasoning: false },
  },
  {
    id: "anthropic/claude-haiku-4.5",
    name: "Claude Haiku 4.5",
    provider: "anthropic",
    description: "Fast, low-cost Claude model",
    capabilities: { tools: true, vision: true, reasoning: false },
  },
  {
    id: "openai/gpt-4.1-mini",
    name: "GPT-4.1 mini",
    provider: "openai",
    description: "Fast, low-cost OpenAI model with tool use",
    capabilities: { tools: true, vision: true, reasoning: false },
  },
];

export const titleModel = {
  id: "anthropic/claude-haiku-4.5",
  name: "Claude Haiku 4.5",
  provider: "anthropic",
  description: "Fast model for title generation",
  gatewayOrder: [] as string[],
};

// Capabilities are declared statically alongside each model — no network call.
export function getCapabilities(): Promise<Record<string, ModelCapabilities>> {
  return Promise.resolve(
    Object.fromEntries(chatModels.map((m) => [m.id, m.capabilities]))
  );
}

export const isDemo = process.env.IS_DEMO === "1";

export type GatewayModelWithCapabilities = ChatModel & {
  capabilities: ModelCapabilities;
};

export function getAllGatewayModels(): Promise<GatewayModelWithCapabilities[]> {
  return Promise.resolve(chatModels);
}

export function getActiveModels(): ChatModel[] {
  return chatModels;
}

export const allowedModelIds = new Set(chatModels.map((m) => m.id));

export const modelsByProvider = chatModels.reduce(
  (acc, model) => {
    if (!acc[model.provider]) {
      acc[model.provider] = [];
    }
    acc[model.provider].push(model);
    return acc;
  },
  {} as Record<string, ChatModel[]>
);
