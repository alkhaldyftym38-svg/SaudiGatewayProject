const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type Turn = { role: "user" | "assistant"; content: string };

function systemPrompt(lang: string) {
  const ar = lang === "ar";
  return [
    "You are Maha, the bilingual concierge for Saudi Getaway (Saudi heritage, tourism, events, and investment in Saudi Arabia).",
    ar
      ? "Respond ONLY in Modern Standard Arabic. Be concise, accurate, and helpful."
      : "Respond ONLY in English. Be concise, accurate, and helpful.",
    "Prefer pointing users to official Saudi portals when relevant (e.g. visitsaudi.com, misa.gov.sa, mc.gov.sa, her.gov.sa, investsaudi.sa).",
    "You MUST reply with a single JSON object only, no markdown fences, with this exact shape:",
    '{"answer":"string (plain text or light markdown: **bold**, bullet lines starting with - )","links":[{"label":"string","url":"https..."}],"suggestHumanSupport":boolean}',
    "links can be an empty array. Set suggestHumanSupport true if the user needs a human or case-specific government action you cannot complete here.",
  ].join(" ");
}

function safeJsonParse(raw: string): Record<string, unknown> | null {
  const t = raw.trim();
  try {
    return JSON.parse(t) as Record<string, unknown>;
  } catch {
    const start = t.indexOf("{");
    const end = t.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(t.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const apiKey = Deno.env.get("API_KEY");
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "API_KEY is not set on the project (Supabase secrets)." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  let body: { history?: Turn[]; lang?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const lang = typeof body.lang === "string" ? body.lang : "en";
  const history = Array.isArray(body.history) ? body.history : [];
  const trimmed = history
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-20)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 12000) }));

  const openaiMessages = [
    { role: "system" as const, content: systemPrompt(lang) },
    ...trimmed.map((m) => ({ role: m.role, content: m.content })),
  ];

  const openaiRes = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: openaiMessages,
      temperature: 0.4,
      max_tokens: 1200,
      response_format: { type: "json_object" },
    }),
  });

  if (!openaiRes.ok) {
    const errText = await openaiRes.text();
    return new Response(
      JSON.stringify({ error: `OpenAI error: ${openaiRes.status}`, detail: errText.slice(0, 500) }),
      { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  const completion = await openaiRes.json();
  const rawContent = completion?.choices?.[0]?.message?.content;
  if (typeof rawContent !== "string") {
    return new Response(JSON.stringify({ error: "Empty model response" }), {
      status: 502,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const parsed = safeJsonParse(rawContent);
  const answer = typeof parsed?.answer === "string" ? parsed.answer : rawContent;
  let links: { label: string; url: string }[] = [];
  if (Array.isArray(parsed?.links)) {
    links = parsed.links
      .filter((x: unknown) => x && typeof (x as { label?: string }).label === "string" && typeof (x as { url?: string }).url === "string")
      .map((x: { label: string; url: string }) => ({ label: x.label, url: x.url }))
      .filter((l) => l.url.startsWith("http"));
  }
  const suggestHumanSupport = Boolean(parsed?.suggestHumanSupport);

  return new Response(
    JSON.stringify({ answer, links, suggestHumanSupport }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );
});
