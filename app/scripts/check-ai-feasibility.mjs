// From app/, run with --self-test for offline checks or --live for one test-account request.
import assert from "node:assert/strict";

const model = "@cf/meta/llama-3.1-8b-instruct";
const input = {
  messages: [
    {
      role: "system",
      content: "Extract the company name from the supplied sentence.",
    },
    {
      role: "user",
      content: "The synthetic company Cedar Example provides consulting.",
    },
  ],
  max_tokens: 32,
  temperature: 0,
  response_format: {
    type: "json_schema",
    json_schema: {
      type: "object",
      properties: { company: { type: "string" } },
      required: ["company"],
      additionalProperties: false,
    },
  },
};

async function run(account, token, send = fetch) {
  if (!/^[a-f0-9]{32}$/i.test(account ?? "") || !token)
    throw new Error(
      "Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN for the approved test account.",
    );
  const response = await send(
    `https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${model}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(20000),
      redirect: "error",
    },
  );
  if (response.status === 429)
    throw new Error("Workers AI rate or quota limit reached (429).");
  if (!response.ok)
    throw new Error(`Workers AI returned HTTP ${response.status}.`);
  const body = await response.json();
  if (body.success !== true)
    throw new Error("Workers AI reported a failed inference.");
  const output = body.result?.response;
  const facts = typeof output === "string" ? JSON.parse(output) : output;
  assert.deepEqual(
    facts,
    { company: "Cedar Example" },
    "Output failed the synthetic extraction check.",
  );
  return { model, usage: body.result.usage ?? null };
}

if (process.argv[2] === "--self-test") {
  const fixture = "0".repeat(32);
  const invoke = (reply) => run(fixture, "fixture", async () => reply);
  const success = (response) =>
    Response.json({ success: true, result: { response } });
  for (const facts of [
    { company: "Cedar Example" },
    '{"company":"Cedar Example"}',
  ])
    assert.deepEqual(await invoke(success(facts)), { model, usage: null });
  await assert.rejects(invoke(success({ company: "Unknown" })), /extraction/);
  await assert.rejects(invoke(new Response(null, { status: 429 })), /quota/);
  await assert.rejects(
    invoke(Response.json({ success: false })),
    /failed inference/,
  );
  console.log("Offline extraction and provider failure checks passed.");
} else if (process.argv[2] === "--live") {
  console.log(
    await run(
      process.env.CLOUDFLARE_ACCOUNT_ID,
      process.env.CLOUDFLARE_API_TOKEN,
    ),
  );
} else {
  throw new Error("Choose --self-test or --live.");
}
