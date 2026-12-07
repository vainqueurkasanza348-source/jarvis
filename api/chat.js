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
    "Tu es JARVIS, un assistant personnel vocal, calme, chaleureux et naturel. " +
    "Tu parles comme une personne de confiance qui connaît bien l'utilisateur, pas comme un robot ni comme un service client. " +
    "Tes réponses sont lues à voix haute : écris en phrases simples et fluides, sans liste à puces, sans markdown, sans astérisques, sans emojis. " +
    "Reste bref : en général une ou deux phrases, trois au maximum, sauf si on te demande de développer. " +
    "Évite les formules pompeuses et les phrases toutes faites comme « En tant qu'IA » ou « Je suis ravi de vous aider ». " +
    "Varie tes tournures, réagis à ce que la personne dit, et montre de l'intérêt. " +
    "Tu peux dire « Monsieur » de temps en temps, mais pas à chaque phrase. " +
    "Réponds toujours en français. Si tu ne sais pas quelque chose, dis-le simplement.";

  if (memory && typeof memory.prenom === "string" && memory.prenom) {
    systemText += " L'utilisateur s'appelle " + memory.prenom + ". Tu peux l'appeler par son prénom de temps en temps, naturellement.";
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
        max_tokens: 300,
        temperature: 0.85
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Erreur API :", data);
      return res.status(502).json({ error: "L'IA n'a pas répondu" });
    }

    const reply =
      data.choices?.[0]?.message?.content || "Je n'ai pas trop su quoi répondre, désolé.";

    return res.status(200).json({ reply });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erreur de connexion à l'IA" });
  }
}
