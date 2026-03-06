import type { Express } from "express";
import { createServer, type Server } from "node:http";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const SYSTEM_PROMPT = `You are an expert Apple Shortcuts automation engineer. When given a user request, generate a detailed, functional Apple Shortcuts workflow specification.

Return ONLY valid JSON with this exact structure:
{
  "name": "Shortcut name (concise, 2-4 words)",
  "description": "What this shortcut does (1-2 sentences)",
  "category": "one of: Media, Productivity, Social, Utility, File Management, Communication, Web, System",
  "difficulty": "one of: Beginner, Intermediate, Advanced",
  "estimatedTime": "estimated build time like '5 min' or '15 min'",
  "steps": [
    {
      "index": 1,
      "action": "Action name from Apple Shortcuts",
      "detail": "Specific details, values, parameters for this action",
      "type": "one of: input, process, condition, output, web, media, system"
    }
  ],
  "tips": ["Helpful tip 1", "Helpful tip 2"],
  "requiredApps": ["App1", "App2"]
}

Make steps specific and actionable. Include exactly the Shortcuts actions needed. Keep steps between 4-12.`;

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/generate-shortcut", async (req, res) => {
    try {
      const { prompt } = req.body;
      if (!prompt?.trim()) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
        max_completion_tokens: 2048,
      });

      const content = response.choices[0]?.message?.content ?? "";

      let shortcutData;
      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        shortcutData = JSON.parse(jsonMatch ? jsonMatch[0] : content);
      } catch {
        return res.status(500).json({ error: "Failed to parse shortcut data" });
      }

      res.json({ shortcut: shortcutData });
    } catch (error) {
      console.error("Error generating shortcut:", error);
      res.status(500).json({ error: "Failed to generate shortcut" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
