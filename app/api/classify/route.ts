import { NextRequest, NextResponse } from 'next/server';
import { classifySession } from '@/lib/classifier';
import { generateNarrative } from '@/lib/llmNarrative';
import { ShopperSession } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { session: ShopperSession; enrich?: boolean };

    if (!body?.session) {
      return NextResponse.json({ error: 'Missing session in request body' }, { status: 400 });
    }

    const result = classifySession(body.session);

    if (body.enrich) {
      const { narrative, nudge } = await generateNarrative(result);
      result.narrative = narrative;
      result.recommendedAction.nudge = nudge;
      result.generatedBy = 'rules+llm';
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error('classify route error', err);
    return NextResponse.json({ error: 'Classification failed' }, { status: 500 });
  }
}
