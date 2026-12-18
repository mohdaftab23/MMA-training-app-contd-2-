import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ApiServiceError,
  DEFAULT_GEMINI_MODEL,
  getGeminiHealthStatus,
  looksLikeSecret,
  mapGeminiError,
  redactSecrets,
  resolveGeminiApiKey,
  resolveGeminiModel,
} from './geminiConfig';
import { handleCoachRequest, handlePlanRequest } from './geminiHandlers';

const FAKE_AQ_TOKEN = ['AQ', 'TestOnlyNotARealToken000000000000000000000'].join('.');
const FAKE_AIZA_KEY = ['AIza', 'SyTestOnlyNotARealKey000000000000000'].join('');
const FAKE_SK_KEY = ['sk', 'proj', 'TestOnlyNotARealKey000000000000000'].join('-');

test('resolveGeminiModel falls back to gemini-3.8-flash when unset or blank', () => {
  assert.equal(DEFAULT_GEMINI_MODEL, 'gemini-3.8-flash');
  assert.equal(resolveGeminiModel({}), 'gemini-3.8-flash');
  assert.equal(resolveGeminiModel({ GEMINI_MODEL: '   ' }), 'gemini-3.8-flash');
});

test('resolveGeminiModel accepts valid Gemini model names and normalizes models/ prefix', () => {
  assert.equal(resolveGeminiModel({ GEMINI_MODEL: 'gemini-3.8-flash' }), 'gemini-3.8-flash');
  assert.equal(resolveGeminiModel({ GEMINI_MODEL: 'gemini-4-hydrogen' }), 'gemini-4-hydrogen');
  assert.equal(resolveGeminiModel({ GEMINI_MODEL: 'models/gemini-3.8-flash' }), 'gemini-3.8-flash');
});

test('resolveGeminiModel safely ignores secret tokens, falls back to gemini-3.8-flash, and never leaks them', () => {
  for (const badVal of [FAKE_AQ_TOKEN, FAKE_AIZA_KEY, FAKE_SK_KEY]) {
    assert.equal(looksLikeSecret(badVal), true);
    assert.equal(
      resolveGeminiModel({ GEMINI_MODEL: badVal, GEMINI_API_KEY: FAKE_AIZA_KEY }),
      'gemini-3.8-flash'
    );
  }
});

test('resolveGeminiModel falls back cleanly when value matches GEMINI_API_KEY even without known prefix', () => {
  const customKey = 'my-custom-opaque-key-987654321';
  assert.equal(
    resolveGeminiModel({ GEMINI_API_KEY: customKey, GEMINI_MODEL: customKey }),
    'gemini-3.8-flash'
  );
});

test('resolveGeminiModel rejects malformed model names cleanly', () => {
  assert.throws(
    () => resolveGeminiModel({ GEMINI_MODEL: 'not a valid model!' }),
    (err: unknown) => {
      assert.ok(err instanceof ApiServiceError);
      assert.equal(err.code, 'GEMINI_MODEL_INVALID');
      return true;
    }
  );
});

test('resolveGeminiApiKey reports missing key and detects swapped model name', () => {
  assert.throws(
    () => resolveGeminiApiKey({}),
    (err: unknown) => {
      assert.ok(err instanceof ApiServiceError);
      assert.equal(err.status, 503);
      assert.equal(err.code, 'GEMINI_KEY_MISSING');
      return true;
    }
  );

  assert.throws(
    () => resolveGeminiApiKey({ GEMINI_API_KEY: 'gemini-3.8-flash' }),
    (err: unknown) => {
      assert.ok(err instanceof ApiServiceError);
      assert.equal(err.code, 'GEMINI_KEY_INVALID_FORMAT');
      return true;
    }
  );
});

test('getGeminiHealthStatus falls back to gemini-3.8-flash and never leaks a misconfigured secret in GEMINI_MODEL', () => {
  const status = getGeminiHealthStatus({
    GEMINI_API_KEY: FAKE_AIZA_KEY,
    GEMINI_MODEL: FAKE_AQ_TOKEN,
  });
  assert.equal(status.ok, true);
  assert.equal(status.geminiConfigured, true);
  assert.equal(status.modelValid, true);
  assert.equal(status.model, 'gemini-3.8-flash');
  assert.ok(status.warning);
  assert.equal(JSON.stringify(status).includes(FAKE_AQ_TOKEN), false);
  assert.equal(JSON.stringify(status).includes(FAKE_AIZA_KEY), false);
});

test('mapGeminiError maps auth, 404 model, quota, timeout, network, and invalid JSON safely', () => {
  const authErr = mapGeminiError(new Error(`403 API_KEY_INVALID for ${FAKE_AIZA_KEY}`), { apiKey: FAKE_AIZA_KEY });
  assert.equal(authErr.code, 'GEMINI_AUTH_ERROR');
  assert.equal(authErr.message.includes(FAKE_AIZA_KEY), false);

  const notFoundErr = mapGeminiError(new Error(`404 Model '${FAKE_AQ_TOKEN}' not found.`));
  assert.equal(notFoundErr.code, 'GEMINI_MODEL_NOT_FOUND');
  assert.equal(notFoundErr.message.includes(FAKE_AQ_TOKEN), false);

  const quotaErr = mapGeminiError(new Error('429 RESOURCE_EXHAUSTED'));
  assert.equal(quotaErr.code, 'GEMINI_QUOTA_ERROR');

  const timeoutErr = mapGeminiError(new Error('Request timeout'));
  assert.equal(timeoutErr.code, 'GEMINI_TIMEOUT');

  const netErr = mapGeminiError(new TypeError('fetch failed'));
  assert.equal(netErr.code, 'GEMINI_NETWORK_ERROR');

  const jsonErr = mapGeminiError(new SyntaxError('Unexpected token'));
  assert.equal(jsonErr.code, 'INVALID_AI_RESPONSE');

  assert.equal(redactSecrets(`bad ${FAKE_AQ_TOKEN} key`, []), 'bad [REDACTED] key');
});

test('getGeminiConfig uses GEMINI_API_KEY only for auth and falls back to gemini-3.8-flash when GEMINI_MODEL holds a stale secret', async () => {
  const prevModel = process.env.GEMINI_MODEL;
  const prevKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = FAKE_AIZA_KEY;
  process.env.GEMINI_MODEL = FAKE_AQ_TOKEN;

  try {
    const status = getGeminiHealthStatus();
    assert.equal(status.geminiConfigured, true);
    assert.equal(status.model, 'gemini-3.8-flash');
    assert.equal(JSON.stringify(status).includes(FAKE_AQ_TOKEN), false);

    // Ensure handler never throws GEMINI_MODEL_IS_SECRET (it uses gemini-3.8-flash and only fails auth on fake key)
    await assert.rejects(
      () => handleCoachRequest({ message: 'How do I throw a jab?', context: {} }),
      (err: unknown) => {
        assert.ok(err instanceof ApiServiceError);
        assert.notEqual(err.code, 'GEMINI_MODEL_IS_SECRET');
        assert.equal(err.message.includes(FAKE_AQ_TOKEN), false);
        assert.equal(err.message.includes(FAKE_AIZA_KEY), false);
        return true;
      }
    );
  } finally {
    if (prevModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = prevModel;
    if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevKey;
  }
});

test('both handleCoachRequest and handlePlanRequest report clear error when GEMINI_API_KEY is missing', async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  const prevModel = process.env.GEMINI_MODEL;
  delete process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_MODEL;

  try {
    await assert.rejects(
      () => handleCoachRequest({ message: 'Hi coach', context: {} }),
      (err: unknown) => err instanceof ApiServiceError && err.code === 'GEMINI_KEY_MISSING'
    );
    await assert.rejects(
      () =>
        handlePlanRequest({
          profile: { experience: 'complete-beginner' },
          targetDurationMinutes: 45,
          allowedExerciseIds: ['pushups', 'squats', 'jab', 'cross', 'walking-recovery'],
        }),
      (err: unknown) => err instanceof ApiServiceError && err.code === 'GEMINI_KEY_MISSING'
    );
  } finally {
    if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
    if (prevModel !== undefined) process.env.GEMINI_MODEL = prevModel;
  }
});
