import { GoogleGenAI } from '@google/genai';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';

export class ApiServiceError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiServiceError';
    this.status = status;
    this.code = code;
  }
}

type EnvLike = Record<string, string | undefined>;

const SECRET_PREFIX_PATTERNS = [
  /^AQ\./,
  /^AIza/,
  /^sk-/,
  /^ya29\./,
  /^ghp_/,
  /^gho_/,
  /^xox[baprs]-/,
  /^hf_/,
  /^AKIA/,
  /^Bearer\s+/i,
  /^__AI/,
];

const VALID_MODEL_PATTERN = /^(?:models\/)?(?:gemini|gemma|learnlm|lyria|genie)[a-z0-9._-]{1,58}$/i;

export function looksLikeSecret(value: string, apiKey?: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (apiKey && trimmed === apiKey.trim()) return true;
  if (SECRET_PREFIX_PATTERNS.some((re) => re.test(trimmed))) return true;
  // Valid Gemini model IDs never exceed ~64 chars or contain uppercase-heavy base64 tokens with '=' / '/'
  if (trimmed.length > 48 && /[A-Z]/.test(trimmed) && /[a-z]/.test(trimmed) && /\d/.test(trimmed)) {
    return true;
  }
  if (trimmed.length > 64) return true;
  return false;
}

export function looksLikeModelName(value: string): boolean {
  return VALID_MODEL_PATTERN.test(value.trim());
}

export function resolveGeminiApiKey(env: EnvLike = process.env): string {
  const apiKey = env.GEMINI_API_KEY?.trim() ?? '';
  if (!apiKey) {
    throw new ApiServiceError(
      503,
      'GEMINI_KEY_MISSING',
      'GEMINI_API_KEY is not configured on the server yet. Add GEMINI_API_KEY to your server environment variables (.env.local or Vercel Project Settings) to enable live AI coaching. Your saved local workouts and plans still work normally.'
    );
  }
  if (looksLikeModelName(apiKey)) {
    throw new ApiServiceError(
      500,
      'GEMINI_KEY_INVALID_FORMAT',
      'Server configuration error: GEMINI_API_KEY appears to contain a model name instead of a secret API key. Set GEMINI_API_KEY to your Gemini API key and GEMINI_MODEL to gemini-3.8-flash.'
    );
  }
  return apiKey;
}

let warnedSecretInModel = false;

export function resolveGeminiModel(env: EnvLike = process.env): string {
  const rawModel = env.GEMINI_MODEL?.trim() ?? '';
  if (!rawModel) {
    return DEFAULT_GEMINI_MODEL;
  }

  const apiKey = env.GEMINI_API_KEY?.trim();
  if (looksLikeSecret(rawModel, apiKey)) {
    if (env === process.env && !warnedSecretInModel) {
      warnedSecretInModel = true;
      console.warn(
        `[FightLab] Ignoring non-model/secret-like value in GEMINI_MODEL; using default model '${DEFAULT_GEMINI_MODEL}'.`
      );
    }
    return DEFAULT_GEMINI_MODEL;
  }

  if (!VALID_MODEL_PATTERN.test(rawModel)) {
    throw new ApiServiceError(
      500,
      'GEMINI_MODEL_INVALID',
      `Server configuration error: GEMINI_MODEL is not a valid Gemini model identifier. Set GEMINI_MODEL to ${DEFAULT_GEMINI_MODEL} (or leave it unset).`
    );
  }

  return rawModel.replace(/^models\//i, '');
}

/**
 * Redacts API keys, auth tokens, and bearer secrets from error text before
 * logging or sending messages back to the browser.
 */
export function redactSecrets(text: string, knownSecrets: string[] = []): string {
  let out = text;
  for (const secret of knownSecrets) {
    const clean = secret.trim();
    if (clean.length >= 6) {
      out = out.split(clean).join('[REDACTED]');
    }
  }
  out = out
    .replace(/AQ\.[A-Za-z0-9._-]+/g, '[REDACTED]')
    .replace(/AIza[A-Za-z0-9_-]{16,}/g, '[REDACTED]')
    .replace(/sk-[A-Za-z0-9_-]{16,}/g, '[REDACTED]')
    .replace(/ya29\.[A-Za-z0-9._-]+/g, '[REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]');
  return out;
}

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

export function getGeminiConfig(env: EnvLike = process.env): {
  client: GoogleGenAI;
  model: string;
  apiKey: string;
} {
  const apiKey = resolveGeminiApiKey(env);
  const model = resolveGeminiModel(env);

  if (env === process.env && cachedClient && cachedApiKey === apiKey) {
    return { client: cachedClient, model, apiKey };
  }

  const client = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  if (env === process.env) {
    cachedClient = client;
    cachedApiKey = apiKey;
  }

  return { client, model, apiKey };
}

export function mapGeminiError(
  err: unknown,
  context: { model?: string; apiKey?: string } = {}
): ApiServiceError {
  if (err instanceof ApiServiceError) return err;

  const rawMessage = err instanceof Error ? err.message : String(err);
  const knownSecrets = [
    context.apiKey ?? '',
    process.env.GEMINI_API_KEY ?? '',
  ].filter(Boolean);
  const safeMessage = redactSecrets(rawMessage, knownSecrets);
  const lower = safeMessage.toLowerCase();

  if (err instanceof SyntaxError) {
    return new ApiServiceError(
      502,
      'INVALID_AI_RESPONSE',
      'The AI returned an unreadable response format. Your existing saved data was preserved — please try again.'
    );
  }

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied') ||
    lower.includes('unauthenticated') ||
    lower.includes('401') ||
    lower.includes('403')
  ) {
    return new ApiServiceError(
      403,
      'GEMINI_AUTH_ERROR',
      'The server Gemini API key could not be authorized. Verify GEMINI_API_KEY in your server environment settings (.env.local or Vercel Project Settings).'
    );
  }

  if (
    lower.includes('404') ||
    lower.includes('not_found') ||
    (lower.includes('model') && lower.includes('not found')) ||
    lower.includes('unsupported model')
  ) {
    const modelLabel =
      context.model && !looksLikeSecret(context.model, context.apiKey)
        ? `'${context.model}'`
        : 'configured in GEMINI_MODEL';
    return new ApiServiceError(
      502,
      'GEMINI_MODEL_NOT_FOUND',
      `The configured Gemini model (${modelLabel}) was not found or is unavailable. Set GEMINI_MODEL to ${DEFAULT_GEMINI_MODEL} (or leave it unset) in your server environment settings.`
    );
  }

  if (
    lower.includes('resource_exhausted') ||
    lower.includes('429') ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  ) {
    return new ApiServiceError(
      429,
      'GEMINI_QUOTA_ERROR',
      'AI coaching quota is temporarily reached. Please wait a moment and try again.'
    );
  }

  if (lower.includes('timeout') || lower.includes('abort')) {
    return new ApiServiceError(
      504,
      'GEMINI_TIMEOUT',
      'The AI coach took too long to respond. Please try again with a shorter prompt.'
    );
  }

  if (
    lower.includes('fetch failed') ||
    lower.includes('enotfound') ||
    lower.includes('econnrefused') ||
    lower.includes('econnreset') ||
    lower.includes('network') ||
    lower.includes('socket')
  ) {
    return new ApiServiceError(
      503,
      'GEMINI_NETWORK_ERROR',
      'Could not connect to the Gemini service due to a network issue. Please try again shortly.'
    );
  }

  return new ApiServiceError(
    502,
    'GEMINI_UPSTREAM_ERROR',
    `Unable to reach the AI service right now: ${safeMessage.slice(0, 180)}`
  );
}

export function getGeminiHealthStatus(env: EnvLike = process.env): {
  ok: true;
  geminiConfigured: boolean;
  model: string | null;
  modelValid: boolean;
  configError?: string;
  warning?: string;
} {
  let apiKeyValid = false;
  let configError: string | undefined;
  let warning: string | undefined;

  try {
    resolveGeminiApiKey(env);
    apiKeyValid = true;
  } catch (err) {
    if (err instanceof ApiServiceError && err.code !== 'GEMINI_KEY_MISSING') {
      configError = err.message;
    }
  }

  const rawModel = env.GEMINI_MODEL?.trim() ?? '';
  if (rawModel && looksLikeSecret(rawModel, env.GEMINI_API_KEY)) {
    warning = `Ignored stale/secret-like value in GEMINI_MODEL; safely using default '${DEFAULT_GEMINI_MODEL}'.`;
  }

  let resolvedModel: string | null = null;
  let modelValid = false;
  try {
    resolvedModel = resolveGeminiModel(env);
    modelValid = true;
  } catch (err) {
    modelValid = false;
    if (err instanceof ApiServiceError) {
      configError = err.message;
    }
  }

  return {
    ok: true,
    geminiConfigured: apiKeyValid && modelValid,
    model: resolvedModel,
    modelValid,
    ...(configError ? { configError } : {}),
    ...(warning ? { warning } : {}),
  };
}
