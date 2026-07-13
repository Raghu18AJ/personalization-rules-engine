import Anthropic from '@anthropic-ai/sdk';
import { ClassificationResult, STATE_LABELS } from './types';

// ---------------------------------------------------------------------------
// The LLM is used for exactly one job: turning deterministic evidence into a
// crisp, human narrative and refining the nudge copy's wording. It never sees
// raw events and never picks the state — the classifier already decided that.
// This keeps the system fast enough to run on every session (rules only) with
// the LLM call as an optional, cacheable enrichment step for the sessions a
// human is actually looking at.
// ---------------------------------------------------------------------------

const client = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

export async function generateNarrative(
  result: ClassificationResult
): Promise<{ narrative: string; nudge: string }> {
  if (!client) {
    // No key configured — deterministic fallback so the app still works end to end.
    return {
      narrative: `Classified as ${STATE_LABELS[result.state]} (${Math.round(
        result.confidence * 100
      )}% confidence) based on: ${result.evidence.map((e) => e.label).join('; ')}.`,
      nudge: result.recommendedAction.nudge,
    };
  }

  const evidenceList = result.evidence.map((e) => `- ${e.label}`).join('\n');

  const prompt = `You are writing for an ecommerce ops dashboard. A rules engine has already classified a shopper session — do not change or second-guess the classification, only explain it and refine the suggested action's copy.

State: ${STATE_LABELS[result.state]}
Confidence: ${Math.round(result.confidence * 100)}%
Evidence:
${evidenceList}

Draft nudge (may edit for clarity/tone, keep the same intent): "${result.recommendedAction.nudge}"

Respond with ONLY valid JSON, no markdown fences, in this exact shape:
{"narrative": "one tight sentence, plain language, no jargon, explaining why this session fits this state", "nudge": "the refined nudge, one sentence, action-oriented, ready to ship"}`;

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 300,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = response.content
      .map((block) => (block.type === 'text' ? block.text : ''))
      .join('')
      .replace(/```json|```/g, '')
      .trim();

    const parsed = JSON.parse(text);
    return {
      narrative: parsed.narrative || result.evidence.map((e) => e.label).join('; '),
      nudge: parsed.nudge || result.recommendedAction.nudge,
    };
  } catch (err) {
    // LLM enrichment is best-effort; never let it break the core classification UX.
    return {
      narrative: `Classified as ${STATE_LABELS[result.state]} based on: ${result.evidence
        .map((e) => e.label)
        .join('; ')}.`,
      nudge: result.recommendedAction.nudge,
    };
  }
}
