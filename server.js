// Servidor mínimo: guarda a chave da API e faz streaming das respostas com pesquisa na web.
// Rodar: ANTHROPIC_API_KEY=sua_chave node server.js   (Node 18 ou mais novo)
const http = require('http'), fs = require('fs');
const KEY = process.env.ANTHROPIC_API_KEY;
if (!KEY) { console.error('Defina a variável ANTHROPIC_API_KEY.'); process.exit(1); }

// Limite simples por IP (10 perguntas por minuto) para proteger o seu gasto com a API.
const hits = new Map();
function allow(ip) {
  const now = Date.now(), arr = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (arr.length >= 10) { hits.set(ip, arr); return false; }
  arr.push(now); hits.set(ip, arr); return true;
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.every(t => now - t >= 60000)) hits.delete(k); }, 300000).unref();

const SYSTEM = 'Você é um assistente útil. Responda em português do Brasil, de forma clara e direta. Para qualquer pergunta que dependa de informação atual ou de fatos verificáveis, pesquise na web antes de responder e baseie a resposta nas fontes encontradas.';

http.createServer(async (req, res) => {
  if (req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(fs.readFileSync(__dirname + '/index.html'));
  }
  if (req.method === 'POST' && req.url === '/chat') {
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    if (!allow(ip)) {
      res.writeHead(429, { 'Content-Type': 'text/event-stream' });
      res.write('data: ' + JSON.stringify({ e: 'Muitas perguntas seguidas. Espere um minuto e tente de novo.' }) + '\n\n');
      return res.end();
    }
    let body = '';
    for await (const c of req) { body += c; if (body.length > 60000) { res.writeHead(413); return res.end(); } }
    let messages;
    try { messages = JSON.parse(body).messages; } catch { res.writeHead(400); return res.end(); }
    const okMsg = m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.length <= 4000;
    if (!Array.isArray(messages) || messages.length < 1 || messages.length > 20 || !messages.every(okMsg)) { res.writeHead(400); return res.end(); }
    messages = messages.map(m => ({ role: m.role, content: m.content }));
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
    const send = o => res.write('data: ' + JSON.stringify(o) + '\n\n');
    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6', max_tokens: 2048, stream: true, system: SYSTEM, messages,
          tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 5 }]
        })
      });
      if (!r.ok) { send({ e: 'Erro da API (' + r.status + ')' }); return res.end(); }
      const dec = new TextDecoder(); let buf = '';
      for await (const chunk of r.body) {
        buf += dec.decode(chunk, { stream: true });
        const lines = buf.split('\n'); buf = lines.pop();
        for (const l of lines) {
          if (!l.startsWith('data: ')) continue;
          let ev; try { ev = JSON.parse(l.slice(6)); } catch { continue; }
          if (ev.type === 'error') send({ e: 'Erro da API' });
          if (ev.type === 'content_block_start' && ev.content_block.type === 'server_tool_use') send({ st: 'Pesquisando na web…' });
          if (ev.type === 'content_block_delta') {
            const d = ev.delta;
            if (d.type === 'text_delta') send({ t: d.text });
            if (d.type === 'citations_delta' && d.citation && d.citation.url) send({ s: { url: d.citation.url, title: d.citation.title } });
          }
        }
      }
    } catch (e) { send({ e: 'Falha de conexão' }); }
    return res.end();
  }
  res.writeHead(404); res.end();
}).listen(process.env.PORT || 3000, () => console.log('Rodando em http://localhost:' + (process.env.PORT || 3000)));
