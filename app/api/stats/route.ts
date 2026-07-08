import { NextResponse } from 'next/server';
import { getStats } from '@/lib/logger';

// Without this, Next.js statically optimizes this route at build time (it
// reads no request data), which would freeze the response at whatever
// interactions.jsonl looked like during `next build` - almost always
// all-zeros - and serve that forever in production. Confirmed by an actual
// `next build`, which marked this route "○ Static" until this was added.
export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(getStats());
}
