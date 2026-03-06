import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const SYSTEM_PROMPT = `You are an expert Apple Shortcuts and Scriptable automation engineer for iOS. When given a user request, generate two things:

1. A detailed Apple Shortcuts workflow specification
2. A ready-to-run Scriptable (iOS JavaScript automation app) script that implements the same automation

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
  "requiredApps": ["App1", "App2"],
  "scriptableCode": "// Complete Scriptable JavaScript code here — valid, runnable JS using Scriptable APIs"
}

For the scriptableCode:
- Write complete, runnable JavaScript for the Scriptable iOS app
- Use only Scriptable built-in APIs: Request, Alert, FileManager, QuickLook, Script, Pasteboard, Photos, CallbackURL, Safari, Notification, etc.
- Make it production-quality with error handling and user-facing messages
- Use async/await throughout
- Add descriptive comments at the top explaining what the script does
- The code must be a valid single JSON string (escape quotes, newlines as \\n)

Make steps specific and actionable. Keep steps between 4-12.`;

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/generate-shortcut", async (req: Request, res: Response) => {
    try {
      const { prompt } = req.body;
      if (!prompt?.trim()) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: prompt.trim() },
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
        max_tokens: 4096,
      });

      const content = completion.choices[0]?.message?.content ?? "";

      let shortcutData: any;
      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        shortcutData = JSON.parse(jsonMatch ? jsonMatch[0] : content);
      } catch {
        return res.status(500).json({ error: "Failed to parse shortcut data" });
      }

      res.json({ shortcut: shortcutData });
    } catch (error: any) {
      console.error("Error generating shortcut:", error);
      res.status(500).json({ error: error.message ?? "Failed to generate shortcut" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
