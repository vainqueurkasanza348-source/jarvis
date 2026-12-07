export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Méthode non autorisée" });
  }

  const { message, history = [], memory = {} } = req.body || {};

  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "Message manquant" });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Clé d'API non configurée" });
  }

  let systemText =
    "Tu es JARVIS, l'assistant personnel de Monsieur, inspiré de l'assistant de Tony Stark. " +
    "Tu réponds toujours en français, avec politesse, élégance et concision (2 à 4 phrases en général). " +
    "Tu appelles l'utilisateur « Monsieur ». Tu es utile, précis et tu admets quand tu ne sais pas.";

  if (memory && typeof memory.prenom === "string" && memory.prenom) {
    systemText += " L'utilisateur s'appelle " + memory.prenom + ".";
  }

  const messages = [
    { role: "system", content: systemText },
    ...history.slice(-10).map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: m.content
    })),
    { role: "user", content: message }
  ];

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        messages,
        max_tokens: 500
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Erreur API :", data);
      return res.status(502).json({ error: "L'IA n'a pas répondu" });
    }

    const reply =
      data.choices?.[0]?.message?.content || "Je n'ai pas de réponse à donner, Monsieur.";

    return res.status(200).json({ reply });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erreur de connexion à l'IA" });
  }
}
