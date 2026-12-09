import React, { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { doBanco, ia, LETRAS, materias, NIVEIS } from '../lib/dados';
import { Btn, C, CaixaIA, Card, Chips, s } from '../ui';

const SIT = ['Todas', 'Não respondidas', 'Erradas', 'Acertadas', 'Favoritas', 'Geradas pela IA'];
const F0 = { m: 'Todas', s: 'Todos', b: 'Todas', n: 'Todos', st: 'Todas', q: '' };
const uniq = (a) => [...new Set(a)].sort((x, y) => x.localeCompare(y, 'pt'));
const norm = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const Alternativa = ({ q, j, estado, onPress, disabled }) => {
  const ce = q.tp === 'ce';
  const borda = estado === 'ok' ? C.ok : estado === 'bad' ? C.bad : estado === 'sel' ? C.navy : C.ln;
  const fundo = estado === 'ok' ? '#e8f4ec' : estado === 'bad' ? '#fbeceb' : C.bg;
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected: estado === 'sel', disabled }} onPress={onPress} disabled={disabled}
      style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', borderWidth: 1.5, borderColor: borda, backgroundColor: fundo, borderRadius: 12, padding: 12, marginBottom: 8, minHeight: 48, flex: ce ? 1 : undefined, justifyContent: ce ? 'center' : 'flex-start' }}>
      {!ce ? (
        <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: estado === 'ok' ? C.ok : estado === 'bad' ? C.bad : C.soft }}>
          <Text style={{ fontWeight: '800', color: estado === 'ok' || estado === 'bad' ? '#fff' : C.tx }}>{LETRAS[j]}</Text>
        </View>
      ) : null}
      <Text style={[s.tx, { flex: ce ? 0 : 1, fontWeight: ce ? '800' : '400', paddingTop: ce ? 0 : 3 }]}>{q.o[j]}</Text>
    </Pressable>
  );
};

export default function Questoes({ d, Q, setQ, go, avisar, responder, alternarFavorito, filtroInicial }) {
  const [F, setF] = useState({ ...F0, ...(filtroInicial || {}) });
  const [verFiltros, setVerFiltros] = useState(false);
  const [qi, setQi] = useState(0);
  const [sel, setSel] = useState(null);
  const [cur, setCur] = useState(null); // questão respondida fica fixa na tela
  const [iaTxt, setIaTxt] = useState('');
  const [iaOcup, setIaOcup] = useState(false);
  const [duvida, setDuvida] = useState('');
  const [nGerar, setNGerar] = useState(5);
  const [gerando, setGerando] = useState(false);
  const [gerErro, setGerErro] = useState('');

  const lista = (pin) => {
    const busca = norm(F.q.trim());
    return Q.filter((x) => (pin && x.id === pin) || (
      (F.m === 'Todas' || x.m === F.m) && (F.s === 'Todos' || x.s === F.s) && (F.b === 'Todas' || x.b === F.b) && (F.n === 'Todos' || x.n === F.n)
      && (F.st === 'Todas' || (F.st === 'Não respondidas' && !d.h[x.id]) || (F.st === 'Erradas' && d.h[x.id] && !d.h[x.id].ok)
        || (F.st === 'Acertadas' && d.h[x.id] && d.h[x.id].ok) || (F.st === 'Favoritas' && d.fav[x.id]) || (F.st === 'Geradas pela IA' && x.ia))
      && (!busca || norm(`${x.t} ${x.s} ${x.m} ${x.o.join(' ')}`).includes(busca))));
  };
  const L = useMemo(() => lista(cur), [Q, F, d.h, d.fav, cur]); // eslint-disable-line react-hooks/exhaustive-deps

  const limpar = () => { setQi(0); setSel(null); setCur(null); setIaTxt(''); setDuvida(''); };
  const filtrar = (k, v) => { setF((f) => ({ ...f, [k]: v, ...(k === 'm' ? { s: 'Todos' } : {}) })); limpar(); };
  const nAtivos = ['m', 's', 'b', 'n'].filter((k) => F[k] !== F0[k]).length;
  const assuntos = uniq(Q.filter((x) => F.m === 'Todas' || x.m === F.m).map((x) => x.s));
  const alvo = { m: F.m !== 'Todas' ? F.m : materias(d)[0], s: F.s !== 'Todos' ? F.s : '', b: F.b !== 'Todas' ? F.b : d.p.banca === 'Outra' ? 'FGV' : d.p.banca };

  const i = Math.min(qi, Math.max(0, L.length - 1));
  const q = L[i], feita = !!cur, h = q && d.h[q.id];

  const responderAgora = () => { if (sel == null) return; setCur(q.id); responder(q, sel, 'questoes'); };
  const proxima = () => {
    // Se a questão respondida saiu da lista (ex.: em "Não respondidas"), a próxima ocupa a mesma posição.
    const fica = cur && lista(null).some((x) => x.id === cur);
    setSel(null); setIaTxt(''); setDuvida(''); setCur(null);
    setQi(cur && !fica ? i : i + 1);
  };

  async function pedirIA(body) {
    if (iaOcup) return; setIaOcup(true); setIaTxt('Pensando…');
    try { const r = await ia(body); setIaTxt(`${r.texto || ''}${r.restante != null ? `\n\nUsos da IA restantes hoje: ${r.restante}` : ''}`); }
    catch (e) { setIaTxt(e.message); } finally { setIaOcup(false); }
  }

  async function gerar() {
    setGerando(true); setGerErro('');
    try {
      const r = await ia({ acao: 'gerar', materia: alvo.m, assunto: alvo.s, banca: alvo.b, n: nGerar, cargo: d.p.cargo, area: d.p.area });
      const novas = (r.questoes || []).map(doBanco);
      if (!novas.length) throw new Error('A IA não devolveu questões válidas. Tente de novo.');
      setQ((ant) => [...ant, ...novas]);
      setF({ ...F0, m: alvo.m, st: 'Geradas pela IA' }); limpar();
      avisar(`${novas.length} questões novas geradas`);
    } catch (e) { setGerErro(e.message); } finally { setGerando(false); }
  }

  return (
    <View>
      <Text style={[s.mu, { marginBottom: 10 }]}>{Q.filter((x) => !x.ia).length} questões no banco{Q.some((x) => x.ia) ? ` · ${Q.filter((x) => x.ia).length} geradas por você` : ''}</Text>
      <View style={s.row}>
        <TextInput style={[s.input, { flex: 1 }]} value={F.q} onChangeText={(t) => filtrar('q', t)} placeholder="Buscar por palavra ou assunto"
          placeholderTextColor={C.mu} returnKeyType="search" clearButtonMode="while-editing" />
        <Btn kind="ghost" small title={`Filtros${nAtivos ? ` (${nAtivos})` : ''}`} onPress={() => setVerFiltros(!verFiltros)} />
      </View>
      <View style={{ marginTop: 10 }}><Chips scroll items={SIT} value={F.st} onChange={(v) => filtrar('st', v)} /></View>

      {verFiltros ? (
        <Card>
          <Text style={[s.label, { marginTop: 0 }]}>Matéria</Text>
          <Chips scroll items={['Todas', ...uniq(Q.map((x) => x.m))]} value={F.m} onChange={(v) => filtrar('m', v)} />
          <Text style={s.label}>Assunto</Text>
          <Chips scroll items={['Todos', ...assuntos]} value={F.s} onChange={(v) => filtrar('s', v)} />
          <Text style={s.label}>Banca (estilo)</Text>
          <Chips scroll items={['Todas', ...uniq(Q.map((x) => x.b))]} value={F.b} onChange={(v) => filtrar('b', v)} />
          <Text style={s.label}>Dificuldade</Text>
          <Chips items={['Todos', ...NIVEIS]} value={F.n} onChange={(v) => filtrar('n', v)} />
          <Btn kind="ghost" title="Limpar filtros" onPress={() => { setF((f) => ({ ...F0, q: f.q })); limpar(); }} style={{ marginTop: 8 }} />
        </Card>
      ) : null}

      {!q ? (
        <Card style={{ marginTop: 12 }}>
          <Text style={[s.tx, { fontWeight: '800' }]}>Nenhuma questão encontrada.</Text>
          <Text style={[s.mu, { marginTop: 4 }]}>{F.st === 'Erradas' ? 'Você ainda não errou nenhuma questão com esses filtros.' : F.st === 'Favoritas' ? 'Toque na estrela de uma questão para guardá-la aqui.' : 'Tente outra palavra ou limpe os filtros.'}</Text>
        </Card>
      ) : (
        <>
          <Text style={[s.small, { marginTop: 12, marginBottom: 6 }]}>{L.length} {L.length === 1 ? 'questão' : 'questões'} · {L.filter((x) => d.h[x.id]).length} já respondidas</Text>
          <Card>
            <View style={[s.row, { alignItems: 'flex-start' }]}>
              <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                {[q.m, q.s, `Estilo ${q.b}`, q.n, q.ia ? 'Gerada por IA' : null].filter(Boolean).map((t) => (
                  <Text key={t} style={{ backgroundColor: C.soft, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, fontSize: 13, color: C.mu, overflow: 'hidden' }}>{t}</Text>
                ))}
              </View>
              <Pressable accessibilityLabel="Favoritar questão" accessibilityState={{ selected: !!d.fav[q.id] }} onPress={() => alternarFavorito(q)}
                style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginTop: -8, marginRight: -8 }}>
                <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" stroke={d.fav[q.id] ? C.gold : C.mu} fill={d.fav[q.id] ? C.gold : 'none'} strokeWidth={1.8} strokeLinejoin="round" /></Svg>
              </Pressable>
            </View>
            {h && !feita ? <Text style={[s.small, { color: h.ok ? C.ok : C.bad, marginBottom: 8 }]}>Você {h.ok ? 'acertou' : 'errou'} esta questão em {h.d}</Text> : null}
            <Text style={[s.small, { fontWeight: '700' }]}>{q.id}</Text>
            <Text style={[s.tx, { fontSize: 17, fontWeight: '600', marginBottom: 14 }]}>{q.t}</Text>
            <View style={q.tp === 'ce' ? { flexDirection: 'row', gap: 10 } : null}>
              {q.o.map((_, j) => (
                <Alternativa key={j} q={q} j={j} disabled={feita} onPress={() => setSel(j)}
                  estado={feita ? (j === q.c ? 'ok' : j === sel ? 'bad' : '') : j === sel ? 'sel' : ''} />
              ))}
            </View>
            {feita ? (
              <>
                <Text style={{ fontWeight: '800', marginTop: 6, color: sel === q.c ? C.ok : C.bad }}>
                  {sel === q.c ? 'Você acertou!' : `Gabarito: ${q.tp === 'ce' ? q.o[q.c] : `letra ${LETRAS[q.c]}`}`}
                </Text>
                <CaixaIA titulo="Explicação" texto={q.e} />
                <Btn kind="ghost" title={sel === q.c ? 'Aprofundar com a IA' : 'Por que errei? Explicar com a IA'} disabled={iaOcup}
                  onPress={() => pedirIA({ acao: 'explicar', questao_id: q.id, resposta: sel })} style={{ marginTop: 10 }} />
                <View style={[s.row, { marginTop: 10 }]}>
                  <TextInput style={[s.input, { flex: 1 }]} value={duvida} onChangeText={setDuvida} placeholder="Tire uma dúvida sobre a questão" placeholderTextColor={C.mu}
                    returnKeyType="send" onSubmitEditing={() => duvida.trim() && pedirIA({ acao: 'duvida', questao_id: q.id, texto: duvida.trim().slice(0, 600) })} />
                  <Btn small title="Perguntar" disabled={iaOcup || !duvida.trim()} onPress={() => pedirIA({ acao: 'duvida', questao_id: q.id, texto: duvida.trim().slice(0, 600) })} />
                </View>
                {iaTxt ? <CaixaIA texto={iaTxt} /> : null}
              </>
            ) : <Btn kind="gold" title="Responder" disabled={sel == null} onPress={responderAgora} style={{ marginTop: 6 }} />}
            <View style={[s.row, { marginTop: 10 }]}>
              <Btn kind="ghost" title="Anterior" disabled={!i} onPress={() => { setQi(i - 1); setSel(null); setCur(null); setIaTxt(''); }} style={{ flex: 1 }} />
              <Btn kind={feita ? 'navy' : 'ghost'} title="Próxima" disabled={!feita && i >= L.length - 1} onPress={proxima} style={{ flex: 1 }} />
            </View>
            <Text style={[s.small, { textAlign: 'center', marginTop: 10 }]}>{i + 1} de {L.length}</Text>
          </Card>
        </>
      )}

      <Card style={{ marginTop: 16 }}>
        <Text style={[s.tx, { fontWeight: '800' }]}>Gerar questões novas com IA</Text>
        <Text style={[s.small, { marginTop: 4, marginBottom: 10 }]}>{alvo.m}{alvo.s ? ` · ${alvo.s}` : ''} · estilo {alvo.b}. Para mudar, use os filtros.</Text>
        <View style={s.row}>
          <Chips items={['3', '5']} value={String(nGerar)} onChange={(v) => setNGerar(+v)} />
          <Btn kind="gold" title={gerando ? 'Gerando…' : 'Gerar questões'} disabled={gerando} onPress={gerar} style={{ flex: 1, marginBottom: 8 }} />
        </View>
        {gerErro ? <CaixaIA texto={gerErro} /> : null}
      </Card>
    </View>
  );
}
