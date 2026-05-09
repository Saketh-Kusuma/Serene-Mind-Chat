import OpenAI from "openai";

const baseURL =
  process.env.LMSTUDIO_BASE_URL ?? "http://localhost:1234/v1";

const apiKey =
  process.env.LMSTUDIO_API_KEY ?? "lm-studio";

export const openai = new OpenAI({ baseURL, apiKey });
