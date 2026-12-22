module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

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
};
