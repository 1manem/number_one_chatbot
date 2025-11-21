# number_one_chatbot

Standalone chatbot server extracted from the `number_one` project.

Run

```powershell
cd 'c:\Users\William\Downloads\number_one_chatbot'
npm install
npm start
```

- Server listens on port 3001 by default. Set `PORT` env var to change it.
- Optional `OPENAI_API_KEY` env var: if set, the server will proxy to OpenAI's chat completions endpoint. Without it, the server replies with a simple echo for local development.

API

- GET /chat — chat UI
- POST /api/chat — { message: string } -> { reply: string }
