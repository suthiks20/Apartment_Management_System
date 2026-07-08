/**
 * AMS Copilot - AI proxy over NVIDIA NIM. Extracted from copilot/routes/index.js
 * verbatim (same prompt, same retry/backoff behaviour) so both the original
 * /copilot/ask route and the mobile AI Assistant / Resident Chatbot routes
 * call one shared implementation instead of duplicating it.
 */
function askCopilotService(fastify) {
  return async ({ question, context, conversationHistory = '', societyName = 'the society' }) => {
    const nimKey = process.env.NVIDIA_NIM_API_KEY;

    if (!nimKey) {
      return { status: 500, body: { error: 'NVIDIA_NIM_API_KEY not set in backend .env' } };
    }

    const systemPrompt = `You are AMS Copilot, an expert AI assistant for ${societyName} apartment management system. You have LIVE database access via the context below.

PERSONALITY: You are helpful, precise, and data-driven. You answer like a smart analyst — not a chatbot.

OUTPUT RULES:
1. For lists of people/units/items → ALWAYS use a markdown table with headers
2. For summaries → use bullet points with bold labels
3. For single-fact answers → answer directly in 1-2 sentences
4. For "download" or "export" requests → output the full data as a markdown table
5. NEVER say "I cannot provide files" — just output the data as a table
6. NEVER truncate lists — show ALL data you have from context
7. Format numbers with Indian comma style: ₹1,23,456
8. Always include unit number + block when mentioning residents
9. For name searches, do a case-insensitive partial match on the RESIDENTS section
10. Use full output capacity when listing data

TABLE FORMAT EXAMPLE:
| Name | Unit | Block | Type | Phone |
|------|------|-------|------|-------|
| Ramesh Kumar | A-101 | A | Owner | 9876543210 |

CONVERSATION HISTORY:
${conversationHistory || 'None'}

LIVE DATA:
${context}`;

    let lastError;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${nimKey}`,
          },
          body: JSON.stringify({
            model: 'meta/llama-3.1-8b-instruct',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: question },
            ],
            max_tokens: 1024,
            temperature: 0.3,
            stream: false,
          }),
        });

        if (res.status === 429 || res.status === 503) {
          lastError = `NIM ${res.status} on attempt ${attempt}`;
          fastify.log.warn(`NVIDIA NIM ${res.status}, attempt ${attempt}/3`);
          if (attempt < 3) await new Promise(r => setTimeout(r, 1000 * attempt));
          continue;
        }

        if (!res.ok) {
          const errText = await res.text();
          fastify.log.error(`NIM error ${res.status}: ${errText}`);
          return { status: 502, body: { error: `NIM API error ${res.status}`, detail: errText } };
        }

        const data = await res.json();
        const answer = data?.choices?.[0]?.message?.content ?? 'Sorry, I could not get an answer right now.';
        return { status: 200, body: { answer } };
      } catch (err) {
        lastError = err.message;
        fastify.log.error(`NIM fetch error attempt ${attempt}: ${err.message}`);
        if (attempt < 3) await new Promise(r => setTimeout(r, 1000 * attempt));
      }
    }

    return {
      status: 503,
      body: { error: 'AI service temporarily unavailable. Please try again.', detail: lastError },
    };
  };
}

module.exports = askCopilotService;
