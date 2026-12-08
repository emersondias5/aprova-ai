// APROVA AI · Edge Function "ia"
// Faz todas as chamadas à IA pelo servidor, com a chave guardada em segredo,
// conferindo o login e o limite diário de cada usuário.
// Segredo obrigatório: GEMINI_API_KEY (grátis, Google AI Studio) ou ANTHROPIC_API_KEY (Claude, pago).
// Opcionais: MODELO_GEMINI, MODELO_IA (Claude), LIMITE_IA_DIA.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const LIMITE = Number(Deno.env.get("LIMITE_IA_DIA") ?? "30");
const MODELO = Deno.env.get("MODELO_IA") ?? "claude-sonnet-5-5";
const NIVEIS = ["Fácil", "Média", "Difícil"];
const NOMES = "Português, Raciocínio Lógico, Informática, Direito Constitucional, Direito Administrativo, Direito Penal, Matemática Financeira, Legislação do SUS, Contabilidade";
const PROF = "Você é professor de cursinho preparatório para concursos públicos no Brasil. Responda em português do Brasil, em texto corrido e curto, sem títulos. Pode usar **negrito** em até duas expressões-chave. Seja exato: use a legislação em vigor e, se não tiver certeza de um detalhe, diga isso.";

const resposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...CORS, "Content-Type": "application/json" } });

class Aviso extends Error {}

const ERRO_IA = "A IA está indisponível agora. Tente de novo em alguns minutos.";

// Usa o Gemini (grátis) se GEMINI_API_KEY existir; senão usa o Claude (ANTHROPIC_API_KEY).
async function chamarIA(system: string, pedido: string, maxTokens = 900): Promise<string> {
  const gemini = Deno.env.get("GEMINI_API_KEY");
  if (gemini) {
    const modelo = Deno.env.get("MODELO_GEMINI") ?? "gemini-flash-latest";
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": gemini, "content-type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: pedido }] }],
        generationConfig: { maxOutputTokens: Math.max(maxTokens * 4, 8192), temperature: 0.7 },
      }),
    });
    if (!r.ok) {
      console.error("Gemini", r.status, (await r.text()).slice(0, 500));
      throw new Aviso(r.status === 429 ? "A IA gratuita atingiu o limite por agora. Tente de novo em alguns minutos." : ERRO_IA);
    }
    const d = await r.json();
    const texto = (d.candidates?.[0]?.content?.parts ?? []).filter((p: { text?: string; thought?: boolean }) => p.text && !p.thought).map((p: { text: string }) => p.text).join("").trim();
    if (!texto) { console.error("Gemini sem texto", JSON.stringify(d).slice(0, 500)); throw new Aviso(ERRO_IA); }
    return texto;
  }
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": Deno.env.get("ANTHROPIC_API_KEY") ?? "",
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({ model: MODELO, max_tokens: maxTokens, system, messages: [{ role: "user", content: pedido }] }),
  });
  if (!r.ok) {
    console.error("Claude", r.status, (await r.text()).slice(0, 500));
    throw new Aviso(ERRO_IA);
  }
  const d = await r.json();
  return (d.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("").trim();
}

function lerJSON(texto: string) {
  const m = texto.match(/[\[{][\s\S]*[\]}]/);
  if (!m) throw new Aviso("A resposta da IA veio num formato inesperado. Tente de novo.");
  try { return JSON.parse(m[0]); } catch { throw new Aviso("A resposta da IA veio num formato inesperado. Tente de novo."); }
}

const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

type Questao = { id: string; materia: string; assunto: string; tipo: string; enunciado: string; alternativas: string[]; gabarito: number };
const formatar = (q: Questao) =>
  `Matéria: ${q.materia}\nAssunto: ${q.assunto}\nEnunciado: ${q.enunciado}\nAlternativas:\n` +
  q.alternativas.map((o, j) => (q.tipo === "ce" ? "- " : "ABCDE"[j] + ") ") + o).join("\n") +
  `\nGabarito: ${q.tipo === "ce" ? q.alternativas[q.gabarito] : "letra " + "ABCDE"[q.gabarito]}`;

// Chaves novas (sb_publishable_ / sb_secret_) quando existirem; senão as antigas (anon / service_role)
function chave(nova: string, antiga: string): string {
  try {
    const v = JSON.parse(Deno.env.get(nova) ?? "");
    const k = typeof v === "string" ? v : v?.default ?? Object.values(v ?? {})[0];
    if (typeof k === "string" && k) return k;
  } catch { /* sem chaves novas */ }
  return Deno.env.get(antiga) ?? "";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return resposta({ erro: "Método não permitido." }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, chave("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY"));
  const doUsuario = createClient(url, chave("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY"), {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: { user } } = await doUsuario.auth.getUser();
  if (!user) return resposta({ erro: "Sua sessão expirou. Entre de novo." }, 401);

  let corpo: Record<string, unknown>;
  try { corpo = await req.json(); } catch { return resposta({ erro: "Pedido inválido." }, 400); }
  const acao = corpo.acao;

  if (acao === "excluir_conta") {
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) { console.error(error); return resposta({ erro: "Não consegui excluir a conta agora. Tente de novo." }, 500); }
    return resposta({ ok: true });
  }
  if (!["explicar", "duvida", "gerar", "edital"].includes(acao as string)) return resposta({ erro: "Ação desconhecida." }, 400);

  const { data: usado, error: eLimite } = await admin.rpc("consumir_ia", { p_user: user.id, p_limite: LIMITE });
  if (eLimite) { console.error(eLimite); return resposta({ erro: "Erro no servidor. Tente de novo." }, 500); }
  if (usado < 0) return resposta({ erro: `Você usou a IA ${LIMITE} vezes hoje, que é o limite diário. Amanhã ele renova.` }, 429);
  const restante = LIMITE - usado;

  try {
    if (acao === "explicar" || acao === "duvida") {
      const { data: q } = await doUsuario.from("questoes").select("*").eq("id", txt(corpo.questao_id, 40)).maybeSingle();
      if (!q) throw new Aviso("Questão não encontrada.");
      let pedido: string;
      if (acao === "explicar") {
        const r = Number(corpo.resposta);
        const acertou = r === q.gabarito;
        const marcada = q.tipo === "ce" ? q.alternativas[r] : "a letra " + "ABCDE"[r];
        pedido = `O aluno ${acertou ? "acertou" : `errou, marcando ${marcada},`} nesta questão:\n${formatar(q)}\n\nEm até 130 palavras, explique ${acertou ? "por que o gabarito está certo e qual é a pegadinha das outras opções" : "por que a resposta do aluno está errada, qual raciocínio provavelmente o levou a ela e por que o gabarito está certo"}. Termine com uma linha começando com "Dica:" para memorizar.`;
      } else {
        const duvida = txt(corpo.texto, 600);
        if (!duvida) throw new Aviso("Escreva sua dúvida.");
        pedido = `O aluno está estudando esta questão:\n${formatar(q)}\n\nDúvida do aluno: """${duvida}"""\n\nResponda à dúvida em até 120 palavras. Se ela não tiver relação com estudos para concursos, diga educadamente que só pode ajudar com o conteúdo.`;
      }
      return resposta({ texto: await chamarIA(PROF, pedido, 700), restante });
    }

    if (acao === "gerar") {
      const materia = txt(corpo.materia, 60), assunto = txt(corpo.assunto, 80), banca = txt(corpo.banca, 30) || "FGV";
      const cargo = txt(corpo.cargo, 60) || "cargo de nível médio", area = txt(corpo.area, 30);
      const n = Math.min(5, Math.max(1, Number(corpo.n) || 3));
      if (!materia) throw new Aviso("Escolha uma matéria.");
      const ce = banca === "Cebraspe";
      const pedido = `Crie ${n} questões INÉDITAS de concurso público no estilo da banca ${banca}, da matéria "${materia}"${assunto ? `, assunto "${assunto}"` : ", em assuntos variados e muito cobrados"}, para o cargo de ${cargo}${area ? ` (área ${area})` : ""}. ${ce ? "Formato Certo/Errado: cada item é uma afirmação para o candidato julgar; misture itens certos e errados." : "Múltipla escolha com 5 alternativas plausíveis e só uma correta; varie a posição da correta."} Use só fatos de que tenha certeza e não copie questões de provas reais.\nResponda SOMENTE com JSON válido: um array de objetos {"s":"assunto curto","n":"Fácil" ou "Média" ou "Difícil","t":"enunciado","o":${ce ? '["Certo","Errado"]' : '["5 alternativas, sem letras"]'},"c":índice da correta começando em 0,"e":"explicação do gabarito em até 70 palavras"}.`;
      const v = lerJSON(await chamarIA(PROF, pedido, 3500));
      const lista = Array.isArray(v) ? v : Array.isArray(v?.questoes) ? v.questoes : [];
      const linhas = [];
      for (const x of lista) {
        const o = ce ? ["Certo", "Errado"] : Array.isArray(x?.o) ? x.o.map((a: unknown) => String(a).slice(0, 400)) : [];
        if (typeof x?.t !== "string" || o.length < (ce ? 2 : 4) || o.length > 5 || !Number.isInteger(x.c) || x.c < 0 || x.c >= o.length || typeof x.e !== "string") continue;
        linhas.push({
          id: "IA-" + crypto.randomUUID().slice(0, 13), materia, assunto: txt(x.s, 60) || assunto || "Geral", banca,
          nivel: NIVEIS.includes(x.n) ? x.n : "Média", tipo: ce ? "ce" : "me", enunciado: x.t.slice(0, 2000),
          alternativas: o, gabarito: x.c, explicacao: x.e.slice(0, 1200), origem: "ia", autor: user.id,
        });
      }
      if (!linhas.length) throw new Aviso("A IA não devolveu questões válidas. Tente de novo.");
      const { data, error } = await admin.from("questoes").insert(linhas).select();
      if (error) { console.error(error); throw new Aviso("Não consegui salvar as questões. Tente de novo."); }
      return resposta({ questoes: data, restante });
    }

    // edital
    const texto = txt(corpo.texto, 15000);
    if (texto.length < 20) throw new Aviso("Cole um trecho maior do edital.");
    const pedido = `Leia o trecho de edital de concurso público abaixo e extraia as disciplinas do conteúdo programático. Quando a disciplina corresponder a uma destas, use exatamente este nome: ${NOMES}. Responda SOMENTE com JSON válido: {"cargo":"cargo citado ou vazio","materias":[{"nome":"nome curto da disciplina","peso":1, 2 ou 3 conforme o número de questões ou a extensão do conteúdo,"assuntos":["até 8 tópicos principais, curtos"]}]}. No máximo 8 disciplinas. Não invente disciplinas que não estejam no texto.\n\nEDITAL:\n"""\n${texto}\n"""`;
    const v = lerJSON(await chamarIA("Você extrai dados de editais de concursos públicos brasileiros com precisão.", pedido, 1500));
    const materias = (Array.isArray(v?.materias) ? v.materias : [])
      .filter((x: { nome?: unknown }) => typeof x?.nome === "string" && x.nome.trim())
      .slice(0, 8)
      .map((x: { nome: string; peso?: unknown; assuntos?: unknown }) => ({
        nome: x.nome.trim().slice(0, 50),
        peso: [1, 2, 3].includes(Number(x.peso)) ? Number(x.peso) : 2,
        assuntos: (Array.isArray(x.assuntos) ? x.assuntos : []).filter((s: unknown) => typeof s === "string").slice(0, 8).map((s: string) => s.slice(0, 80)),
      }));
    return resposta({ cargo: txt(v?.cargo, 60), materias, restante });
  } catch (e) {
    await admin.rpc("devolver_ia", { p_user: user.id });
    if (e instanceof Aviso) return resposta({ erro: e.message }, 422);
    console.error(e);
    return resposta({ erro: "A IA não conseguiu responder agora. Tente de novo." }, 500);
  }
});
