const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use(express.json({ limit: '16kb' }));

// Server-side proxy for proposal notification webhook so credentials stay out of client code
app.post('/api/webhook', async (req, res) => {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (!webhookUrl) {
    return res.status(204).end();
  }

  try {
    const { content, embeds } = req.body || {};
    if (typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ error: 'Invalid payload' });
    }

    const safeEmbeds = Array.isArray(embeds)
      ? embeds.slice(0, 1).map((embed) => ({
          title: typeof embed?.title === 'string' ? embed.title.slice(0, 256) : undefined,
          description: typeof embed?.description === 'string' ? embed.description.slice(0, 2000) : undefined,
          color: typeof embed?.color === 'number' ? embed.color : undefined,
          timestamp: typeof embed?.timestamp === 'string' ? embed.timestamp : new Date().toISOString(),
        }))
      : [];

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: content.slice(0, 2000),
        embeds: safeEmbeds,
      }),
    });

    if (!response.ok) {
      return res.status(502).json({ error: 'Upstream webhook error' });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.warn('Webhook proxy error:', err.message);
    return res.status(502).json({ error: 'Failed to dispatch notification' });
  }
});

// Serve only the active static directories (old photo folder stays on disk but unlinked)
const frameStaticOptions = { maxAge: '1d' };
app.use('/frames', express.static(path.join(__dirname, 'frames'), frameStaticOptions));
app.use('/Media', express.static(path.join(__dirname, 'Media')));
app.use('/js', express.static(path.join(__dirname, 'js')));

// Explicitly block unlinked photo directory so none of the old images can load
app.use('/Vidi', (req, res) => {
  res.status(404).end();
});

// Serve index.html for the root and fallback GET routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Not found' });
  }
  return res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`BLOOM server running at http://${HOST}:${PORT}`);
});
