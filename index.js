export default {
  async fetch(request, env, ctx) {
    if (request.method !== "POST") {
      return new Response("Bot is running");
    }

    if (
      request.headers.get("X-Telegram-Bot-Api-Secret-Token")
      !== env.WEBHOOK_SECRET
    ) {
      return new Response("Forbidden", { status: 403 });
    }

    const update = await request.json();
    const message = update.message;

    if (message?.text) {
      ctx.waitUntil(handleMessage(message, env));
    }

    return new Response("OK");
  }
};

async function handleMessage(message, env) {
  const chatId = message.chat.id;

  let answer;

  try {
    if (message.text === "/start") {
      answer = "Привет! Я ИИ-помощник Qwen.";
    } else {
      const result = await env.AI.run(
        "@cf/qwen/qwen3.8-27b",
        {
          messages: [
            {
              role: "system",
              content: "Ты полезный ИИ-помощник."
            },
            {
              role: "user",
              content: message.text
            }
          ],
          reasoning_effort: "low",
          max_completion_tokens: 500
        }
      );

      answer = result.choices?.[0]?.message?.content
        || "Не удалось получить ответ.";
    }
  } catch {
    answer = "ИИ временно недоступен.";
  }

  await fetch(
    `https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: answer.slice(0, 4000)
      })
    }
  );
}
