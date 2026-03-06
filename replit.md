# Shortcut AI

An AI-powered iOS app that generates custom Apple Shortcuts from natural language descriptions. Features a Raycast-inspired command-line design.

## Architecture

- **Frontend**: Expo React Native (Expo Router file-based routing)
- **Backend**: Express.js server on port 5000
- **AI**: Replit AI Integrations (OpenAI gpt-5.1) — no user API key required
- **Storage**: AsyncStorage (client-side shortcut history)

## Key Features

- Natural language prompt input → structured Apple Shortcuts blueprint
- Step-by-step action breakdown with types (input, web, media, process, etc.)
- History screen with all previously generated shortcuts
- Full detail view with share functionality
- Raycast-inspired dark terminal aesthetic

## Project Structure

```
app/
  _layout.tsx          # Root layout with providers (ShortcutProvider, QueryClient)
  (tabs)/
    _layout.tsx        # Tab layout (NativeTabs for iOS 26 liquid glass, fallback BlurView)
    index.tsx          # Generator screen — main command interface
    history.tsx        # History of saved shortcuts
  shortcut/
    [id].tsx           # Shortcut detail modal screen

contexts/
  ShortcutContext.tsx  # React context for shortcut history (AsyncStorage backed)

constants/
  colors.ts            # Dark terminal theme (cyan accent #00D9FF)

server/
  routes.ts            # POST /api/generate-shortcut (OpenAI endpoint)
  index.ts             # Express app setup
```

## Color Theme

Dark terminal aesthetic:
- Background: `#0A0A0B`
- Accent: `#00D9FF` (electric cyan)
- Surface: `#111114`
- Text: `#F0F0F5`

## Workflows

- `Start Backend`: `npm run server:dev` — Express on port 5000
- `Start Frontend`: `npm run expo:dev` — Expo Metro on port 8081
