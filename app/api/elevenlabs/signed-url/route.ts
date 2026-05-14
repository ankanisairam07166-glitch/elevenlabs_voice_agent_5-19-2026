// app/api/elevenlabs/signed-url/route.ts
// Creates a signed URL for ElevenLabs private agents (optional but more secure)

import { NextResponse } from 'next/server';

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY!;
const ELEVENLABS_AGENT_ID = process.env.ELEVENLABS_AGENT_ID!;

export async function GET() {
  try {
    if (!ELEVENLABS_API_KEY || !ELEVENLABS_AGENT_ID) {
      return NextResponse.json(
        { error: 'ELEVENLABS_API_KEY or ELEVENLABS_AGENT_ID not set' },
        { status: 500 }
      );
    }

    const res = await fetch(
      `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${ELEVENLABS_AGENT_ID}`,
      {
        headers: {
          'xi-api-key': ELEVENLABS_API_KEY,
        },
      }
    );

    if (!res.ok) {
      const err = await res.text();
      return NextResponse.json(
        { error: `ElevenLabs ${res.status}: ${err}` },
        { status: 500 }
      );
    }

    const data = await res.json() as { signed_url: string };
    console.log('[ElevenLabs] Signed URL obtained ✓');
    return NextResponse.json({ signedUrl: data.signed_url });

  } catch (err: any) {
    console.error('[ElevenLabs] Signed URL error:', err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
