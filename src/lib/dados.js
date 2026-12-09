import { sb } from './supabase';

export const AREAS = {
  Administrativa: ['Português', 'Raciocínio Lógico', 'Informática', 'Direito Constitucional', 'Direito Administrativo'],
  Tribunais: ['Português', 'Direito Constitucional', 'Direito Administrativo', 'Direito Processual Civil', 'Raciocínio Lógico'],
  Policial: ['Português', 'Direito Penal', 'Direito Constitucional', 'Raciocínio Lógico', 'Informática'],
  Fiscal: ['Português', 'Matemática Financeira', 'Contabilidade', 'Direito Tributário', 'Raciocínio Lógico'],
  Bancária: ['Português', 'Matemática Financeira', 'Conhecimentos Bancários', 'Informática', 'Atualidades'],
  Saúde: ['Português', 'Legislação do SUS', 'Raciocínio Lógico', 'Informática', 'Conhecimentos Específicos'],
  Educação: ['Português', 'Legislação Educacional', 'Didática', 'Raciocínio Lógico', 'Atualidades'],
  'Guarda Municipal': ['Português', 'Matemática', 'Estatuto das Guardas Municipais', 'Direito Constitucional', 'Direitos Humanos'],
  'PM e Bombeiros': ['Português', 'Matemática', 'Direito Constitucional', 'Direitos Humanos', 'Direito Penal Militar'],
  'Polícia Penal': ['Português', 'Lei de Execução Penal', 'Direito Penal', 'Direitos Humanos', 'Direito Constitucional'],
  Exército: ['Português', 'Matemática', 'História do Brasil', 'Geografia do Brasil', 'Inglês'],
  Marinha: ['Português', 'Matemática', 'Física', 'Química', 'Inglês'],
  Aeronáutica: ['Português', 'Matemática', 'Física', 'Inglês'],
  Previdenciária: ['Português', 'Direito Previdenciário', 'Raciocínio Lógico', 'Informática', 'Ética no Serviço Público'],
  Legislativa: ['Português', 'Direito Constitucional', 'Processo Legislativo', 'Regimento Interno', 'Informática'],
  Trânsito: ['Português', 'Legislação de Trânsito', 'Direito Constitucional', 'Raciocínio Lógico', 'Informática'],
  'Tecnologia da Informação': ['Português', 'Raciocínio Lógico', 'Banco de Dados', 'Redes de Computadores', 'Engenharia de Software'],
};
export const BANCAS = ['Cebraspe', 'FGV', 'FCC', 'Vunesp', 'Cesgranrio', 'IBFC', 'Instituto AOCP', 'Idecan', 'Consulplan', 'Quadrix', 'Própria (Forças Armadas)', 'Outra'];
export const NIVEIS = ['Fácil', 'Média', 'Difícil'];
export const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const LETRAS = 'ABCDE';

export const chaveDia = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const msDia = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };

export const novo = () => ({
  p: { area: 'Administrativa', cargo: '', banca: 'FGV', data: '', horas: 3, mats: null, ed: null },
  resp: [], h: {}, fav: {}, hoje: {}, min: {}, ult: null,
});

export const doBanco = (r) => ({
  id: r.id, m: r.materia, s: r.assunto, b: r.banca, n: r.nivel, tp: r.tipo, t: r.enunciado,
  o: r.alternativas, c: r.gabarito, e: r.explicacao, ia: r.origem === 'ia',
});

export const materias = (d) => d.p.mats || AREAS[d.p.area] || AREAS.Administrativa;

export function estatisticas(resp) {
  const st = {};
  resp.forEach((r) => { st[r.m] = st[r.m] || [0, 0]; st[r.m][1]++; if (r.ok) st[r.m][0]++; });
  return st;
}
export const pct = (st, m) => (st[m] && st[m][1] ? Math.round((st[m][0] / st[m][1]) * 100) : null);
export const totais = (st) => Object.values(st).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]);

export function diasAte(data) {
  if (!data) return null;
  const [y, m, d] = data.split('-').map(Number);
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((new Date(y, m - 1, d) - t) / 864e5));
}

export function sequencia(d) {
  const dias = new Set(d.resp.map((r) => chaveDia(new Date(r.t))));
  Object.keys(d.min).forEach((k) => { if (d.min[k] > 0) dias.add(k); });
  const x = new Date(); let n = 0;
  if (!dias.has(chaveDia(x))) x.setDate(x.getDate() - 1);
  while (dias.has(chaveDia(x))) { n++; x.setDate(x.getDate() - 1); }
  return n;
}

export function minutosSemana(d) {
  const hoje = new Date(), dow = (hoje.getDay() + 6) % 7; let t = 0;
  for (let i = 0; i <= dow; i++) { const x = new Date(hoje); x.setDate(hoje.getDate() - i); t += d.min[chaveDia(x)] || 0; }
  return t;
}

// Plano semanal: mais tempo para matérias com menor acerto e maior peso no edital.
export function plano(d, st) {
  const L = materias(d), min = Math.round(d.p.horas * 60), out = [];
  const pesoEdital = (m) => { const x = d.p.ed && d.p.ed.find((y) => y.nome === m); return x ? 0.7 + x.peso * 0.2 : 1; };
  const peso = L.map((m) => { const p = pct(st, m); return (p == null ? 1.2 : 1 + (100 - p) / 60) * pesoEdital(m); });
  let k = 0;
  for (let dia = 0; dia < 7; dia++) {
    if (dia === 0) { out.push([{ m: 'Simulado', min: Math.min(min, 180) }, { m: 'Revisão dos erros', min: 45 }]); continue; }
    const b = []; let resto = min;
    while (resto >= 30) {
      const m = L[(k + dia) % L.length];
      const blk = Math.min(resto, peso[L.indexOf(m)] > 1.4 ? 75 : 50);
      b.push({ m, min: blk }); resto -= blk; k++;
    }
    out.push(b);
  }
  return out;
}
export const fmtMin = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` : `${m} min`);

export async function carregar(uid) {
  const [pf, qs, rs, fv] = await Promise.all([
    sb.from('perfis').select('*').eq('id', uid).maybeSingle(),
    sb.from('questoes').select('*').order('id').limit(5000),
    sb.from('respostas').select('questao_id,resposta,acertou,criado_em').order('criado_em').limit(20000),
    sb.from('favoritos').select('questao_id'),
  ]);
  for (const r of [pf, qs, rs, fv]) if (r.error) throw r.error;
  const d = novo(), p = pf.data || {}, e = p.estado || {};
  d.p = { area: p.area || 'Administrativa', cargo: p.cargo || '', banca: p.banca || 'FGV', data: p.data_prova || '', horas: +p.horas_dia || 3, mats: e.mats || null, ed: e.ed || null };
  d.hoje = e.hoje || {}; d.min = e.min || {}; d.ult = e.ult || null;
  const Q = qs.data.map(doBanco), porId = {};
  Q.forEach((q) => { porId[q.id] = q; });
  rs.data.forEach((r) => {
    const q = porId[r.questao_id]; if (!q) return;
    const t = new Date(r.criado_em);
    d.resp.push({ q: q.id, m: q.m, ok: r.acertou, t: t.getTime() });
    d.h[q.id] = { r: r.resposta, ok: r.acertou, d: t.toLocaleDateString('pt-BR') };
  });
  fv.data.forEach((r) => { d.fav[r.questao_id] = 1; });
  return { d, Q, novoUsuario: !p.cargo };
}

export async function salvarPerfil(uid, d) {
  const recentes = (o, n) => Object.fromEntries(Object.keys(o).sort((a, b) => msDia(b) - msDia(a)).slice(0, n).map((k) => [k, o[k]]));
  const { error } = await sb.from('perfis').update({
    area: d.p.area, cargo: d.p.cargo, banca: d.p.banca, data_prova: d.p.data || null, horas_dia: d.p.horas,
    estado: { mats: d.p.mats, ed: d.p.ed, hoje: recentes(d.hoje, 14), min: recentes(d.min, 60), ult: d.ult },
    atualizado_em: new Date().toISOString(),
  }).eq('id', uid);
  if (error) throw error;
}

export const registrarResposta = (questao_id, resposta, origem) =>
  sb.from('respostas').insert({ questao_id, resposta, origem }).then(({ error }) => { if (error) throw error; });

export const favoritar = (questao_id, on) =>
  (on ? sb.from('favoritos').insert({ questao_id }) : sb.from('favoritos').delete().eq('questao_id', questao_id))
    .then(({ error }) => { if (error) throw error; });

export async function ia(body) {
  const { data, error } = await sb.functions.invoke('ia', { body });
  if (error) {
    let m = 'A IA não conseguiu responder agora. Tente de novo.';
    try { const j = await error.context.json(); if (j && j.erro) m = j.erro; } catch (e) { /* sem detalhe */ }
    throw new Error(m);
  }
  if (data && data.erro) throw new Error(data.erro);
  return data;
}

export const embaralhar = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
