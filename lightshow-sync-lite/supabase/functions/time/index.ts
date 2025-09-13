import { serve } from "https://deno.land/std/http/server.ts";
serve((_req) => new Response(JSON.stringify({ serverNowMs: Date.now() }), {
  headers: { "content-type": "application/json" }
}));
