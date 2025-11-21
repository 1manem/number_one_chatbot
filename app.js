const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 3001;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

app.get('/', (req, res) => res.redirect('/chat'));

app.get('/chat', (req, res) => {
  res.render('chatbot');
});

app.post('/api/chat', async (req, res) => {
  const message = req.body.message;
  if (!message) return res.status(400).json({ error: 'empty' });
  // Priority: OpenAI (if key provided) -> Hugging Face (if key provided) -> Echo fallback
  const OPENAI_KEY = process.env.OPENAI_API_KEY;
  if (OPENAI_KEY) {
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_KEY}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: message }],
          max_tokens: 400
        })
      });
      const data = await resp.json();
      const reply = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || JSON.stringify(data);
      return res.json({ reply });
    } catch (e) {
      // fall through to next provider
      console.error('OpenAI error', e && e.message);
    }
  }

  const HUGGINGFACE_API_KEY = process.env.HUGGINGFACE_API_KEY;
  const HUGGINGFACE_MODEL = process.env.HUGGINGFACE_MODEL || 'google/flan-t5-large';
  if (HUGGINGFACE_API_KEY) {
    try {
      const resp = await fetch(`https://api-inference.huggingface.co/models/${HUGGINGFACE_MODEL}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${HUGGINGFACE_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ inputs: message, options: { wait_for_model: true } })
      });
      const data = await resp.json();
      // data can be { error: ... } or an array or object with generated_text
      if (data.error) return res.status(500).json({ error: data.error });
      let reply = '';
      if (Array.isArray(data)) {
        // many models return [{generated_text: '...'}]
        reply = data.map(d => d.generated_text || (typeof d === 'string' ? d : JSON.stringify(d))).join('\n');
      } else if (data.generated_text) {
        reply = data.generated_text;
      } else if (typeof data === 'string') {
        reply = data;
      } else {
        reply = JSON.stringify(data);
      }
      return res.json({ reply });
    } catch (e) {
      console.error('HuggingFace error', e && e.message);
    }
  }

  // Fallback: simple echo reply for offline/local use
  return res.json({ reply: `Echo: ${message}` });
});

app.listen(PORT, () => console.log(`Chatbot server listening on http://localhost:${PORT}`));
