import { GoogleGenAI } from "@google/genai";

export async function generateBoardSummary({ boardTitle, lists, cards }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing in environment variables");
  }

  const ai = new GoogleGenAI({ apiKey });

  const grouped = lists.map((list) => ({
    listTitle: list.title,
    cards: cards
      .filter((c) => String(c.listId) === String(list._id))
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
      .map((c) => ({
        title: c.title,
        description: c.description || "",
      })),
  }));

  const prompt = `
You are a concise project management assistant analyzing a Kanban board named "${boardTitle}".
Here is the current board data as JSON:
${JSON.stringify(grouped, null, 2)}

Return ONLY valid JSON (no markdown fences, no extra text) with this exact shape:
{
  "overview": "2-3 sentence summary of overall progress across lists",
  "bottlenecks": ["short bullet 1", "short bullet 2"],
  "nextSteps": ["short actionable step 1", "short actionable step 2", "short actionable step 3"]
}
If the board is empty, note that clearly in overview and suggest starter tasks in nextSteps.
`.trim();

  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    contents: prompt,
  });

  const rawText = (response.text || "").trim();
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "");

  return JSON.parse(cleaned);
}
