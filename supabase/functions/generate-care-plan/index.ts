// supabase/functions/generate-care-plan/index.ts
import { createClient } from 'npm:@supabase/supabase-js@2';
import { checkPlan, RESPONSE_SCHEMA, SYSTEM_PROMPT } from './plan.ts';

const MODEL = Deno.env.get('GEMINI_MODEL') ?? 'gemini-3.5-flash-lite';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function corsHeaders(req: Request): Record<string, string> {
  const allowed = (Deno.env.get('ALLOWED_ORIGINS') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const origin = req.headers.get('Origin') ?? '';
  return {
    'Access-Control-Allow-Origin': allowed.length ? (allowed.includes(origin) ? origin : allowed[0]) : '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

Deno.serve(async (req: Request) => {
  const cors = corsHeaders(req);
  const reply = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
  const fail = (status: number, code: string, message: string) => reply({ error: { code, message } }, status);

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return fail(405, 'invalid_body', 'Use POST.');

  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    const token = authHeader.replace(/^Bearer\s+/i, '');
    // Uses the caller's own login, so row rules apply. No service-role key.
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    });
    const { data: auth, error: authError } = await db.auth.getUser(token);
    if (!token || authError || !auth.user) return fail(401, 'unauthorized', 'Please sign in again.');

    const body = await req.json().catch(() => null);
    const petId = String(body?.petId ?? '');
    const instructions = String(body?.instructions ?? '').trim();
    const preferences = String(body?.preferences ?? '').trim();
    if (!UUID.test(petId) || instructions.length < 10 || instructions.length > 2000 || preferences.length > 200) {
      return fail(400, 'invalid_body', 'Choose a pet and write 10 to 2000 characters.');
    }

    const { data: pet, error: petError } = await db
      .from('pets').select('species,breed,birth_date,activity_level')
      .eq('id', petId).is('deleted_at', null).maybeSingle();
    if (petError) throw petError;
    if (!pet) return fail(403, 'pet_not_found', 'Pet not found.');

    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) return fail(500, 'not_configured', 'The AI planner is not set up yet.');

    const { data: existing, error: tasksError } = await db
      .from('care_tasks').select('title,category,time_of_day,days_of_week')
      .eq('pet_id', petId).eq('active', true);
    if (tasksError) throw tasksError;

    const { data: allowed, error: limitError } = await db.rpc('claim_ai_generation');
    if (limitError) throw limitError;
    if (!allowed) return fail(429, 'rate_limited', 'You made 10 plans this hour. Try again later.');

    const ownerText = preferences ? `${instructions}\n${preferences}` : instructions;
    const request = JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: JSON.stringify({ pet, instructions, preferences }) }] }],
      generationConfig: {
        responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema: RESPONSE_SCHEMA } },
        maxOutputTokens: 4096,
      },
    });

    let code = 'upstream_unavailable';
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
          method: 'POST',
          headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
          body: request,
          signal: AbortSignal.timeout(12_000),
        });
        if (!res.ok) {
          console.error('gemini status', res.status);
          code = 'upstream_unavailable';
          if (res.status < 500) break; // wrong setup or quota: retrying will not help
          continue;
        }
        code = 'invalid_model_output';
        const out = await res.json();
        const answer = (out.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? '').join('');
        return reply({ plan: checkPlan(JSON.parse(answer), ownerText, existing ?? []) });
      } catch (cause) {
        console.error('generate attempt failed', (cause as Error).name); // never log the owner's text
      }
    }
    return fail(502, code, 'The AI did not answer well. Try again, or add tasks yourself.');
  } catch (cause) {
    console.error('generate-care-plan failed', (cause as Error).message);
    return fail(500, 'server_error', 'Something went wrong. Please try again.');
  }
});
