export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Méthode non autorisée" });
  }

  const { message, history = [] } = req.body || {};

  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "Message manquant" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Clé d'API non configurée" });
  }

  const contents = [
    ...history.slice(-10).map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }]
    })),
    { role: "user", parts: [{ text: message }] }
  ];

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "x-goog-api-key": apiKey,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: "Tu es JARVIS, l'assistant personnel de Monsieur, inspiré de l'assistant de Tony Stark. " +
                    "Tu réponds toujours en français, avec politesse, élégance et concision (2 à 4 phrases en général). " +
                    "Tu appelles l'utilisateur « Monsieur ». Tu es utile, précis et tu admets quand tu ne sais pas."
            }]
          },
          contents
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Erreur API :", data);
      return res.status(502).json({ error: "L'IA n'a pas répondu" });
    }

    const reply =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Je n'ai pas de réponse à donner, Monsieur.";

    return res.status(200).json({ reply });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Erreur de connexion à l'IA" });
  }
}
