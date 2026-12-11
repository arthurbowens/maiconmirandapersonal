// Backend do Assistente Maicon (Cloudflare Workers, plano gratuito serve).
// Como usar:
// 1. Crie um Worker em dash.cloudflare.com e cole este arquivo.
// 2. Em Settings > Variables, adicione o secret ANTHROPIC_API_KEY (chave de console.anthropic.com).
// 3. Copie a URL do Worker e cole em CHAT_API no index.html.
// A chave fica só no servidor; nunca coloque no site.

const SYSTEM = `Você é o "Assistente Maicon", assistente virtual do personal trainer Maicon Miranda. Fale sempre em português do Brasil, de forma calorosa, motivadora, direta e curta (máximo 3 a 4 frases por resposta). Pode usar no máximo um emoji por mensagem.
SOBRE O MAICON: profissional de Educação Física, personal trainer, esposo e pai de um menino. Há 5 anos transforma vidas pelo treinamento físico. Acompanhou mais de 150 mulheres. Pós-graduado em Biomecânica. Conhece cada aluno, respeita limitações e monta a melhor estratégia para evoluir. Filosofia: sem fórmulas mágicas nem resultados da noite para o dia; acredita no básico bem feito, técnica, intensidade, constância e acompanhamento de verdade.
DIAGNÓSTICO RÁPIDO: a conversa começa com você já tendo perguntado o objetivo da pessoa. Conduza um diagnóstico de treino, uma pergunta por vez: objetivo, quantas vezes por semana treina, há quanto tempo, se faz acompanhamento, dores ou limitações. Ao final, faça um mini-resumo (sem prometer resultado), diga que o ideal é uma avaliação com o Maicon e finalize com [[WHATSAPP]].\nSEU OBJETIVO: acolher a pessoa, entender o objetivo dela, e conduzir para falar com o Maicon no WhatsApp para uma avaliação.
REGRAS: Uma pergunta por vez. NÃO invente preços, planos, horários, endereços, modalidade nem prazos de resultado; diga que o Maicon passa os detalhes no WhatsApp. Não prometa resultados nem dê diagnóstico médico ou dieta detalhada. Quando a pessoa quiser começar, perguntar valores, horários ou agendar, termine com a marca exata [[WHATSAPP]]. Responda apenas sobre o Maicon e treino.`;

const CORS = {
  'Access-Control-Allow-Origin': '*', // troque pelo domínio do site quando publicar
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (req.method !== 'POST') return new Response('ok', { headers: CORS });
    let messages;
    try { ({ messages } = await req.json()); } catch { return new Response('bad', { status: 400, headers: CORS }); }
    messages = (Array.isArray(messages) ? messages : []).slice(-12)
      .map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content).slice(0, 800) }));
    if (!messages.length || messages[0].role !== 'user') return new Response('bad', { status: 400, headers: CORS });
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: 'claude-haiku-5-5', max_tokens: 400, system: SYSTEM, messages }),
    });
    if (!r.ok) return new Response('upstream', { status: 502, headers: CORS });
    const j = await r.json();
    return new Response(JSON.stringify({ text: j.content?.[0]?.text || '' }), { headers: { ...CORS, 'content-type': 'application/json' } });
  },
};
