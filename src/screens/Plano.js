import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { DIAS, fmtMin, ia, materias, plano } from '../lib/dados';
import { Btn, C, CaixaIA, Card, s, Topo } from '../ui';

const CORES = ['#0d1b3d', '#c9a227', '#3d5a99', '#8a6d0f', '#6b7a9e', '#b3892a', '#2f6b5a', '#7a3d5a'];

export default function Plano({ d, set, st, avisar }) {
  const [texto, setTexto] = useState('');
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState('');
  const L = materias(d), P = plano(d, st), hoje = new Date().getDay();
  const cor = (m) => { const i = L.indexOf(m); return i >= 0 ? CORES[i % CORES.length] : m === 'Simulado' ? C.gold : '#56607a'; };
  const escura = (c) => c === C.gold || c === '#c9a227' || c === '#b3892a';

  async function lerEdital() {
    if (texto.trim().length < 20) return setErro('Cole um trecho maior do conteúdo programático.');
    setLendo(true); setErro('');
    try {
      const v = await ia({ acao: 'edital', texto: texto.slice(0, 15000) });
      const ms = Array.isArray(v.materias) ? v.materias : [];
      if (!ms.length) throw new Error('Não encontrei matérias nesse texto. Cole o trecho do conteúdo programático do edital.');
      set((ant) => ({ ...ant, p: { ...ant.p, ed: ms, mats: ms.map((x) => x.nome), cargo: v.cargo ? String(v.cargo).slice(0, 60) : ant.p.cargo } }));
      setTexto(''); avisar(`${ms.length} matérias encontradas no edital`);
    } catch (e) { setErro(e.message); } finally { setLendo(false); }
  }

  return (
    <View>
      <Topo><Text style={{ color: C.topMu, fontSize: 14 }}>{d.p.horas}h por dia · mais tempo para as matérias com menor acerto</Text></Topo>
      <Text style={s.h1}>Plano da semana</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginVertical: 10 }}>
        {[...L, 'Simulado'].map((m) => (
          <View key={m} style={s.row}><View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: cor(m) }} /><Text style={s.small}>{m}</Text></View>
        ))}
      </View>
      {[1, 2, 3, 4, 5, 6, 0].map((i) => {
        const total = P[i].reduce((a, b) => a + b.min, 0);
        return (
          <View key={i} style={{ marginBottom: 12 }}>
            <View style={[s.row, s.sp, { marginBottom: 6 }]}>
              <Text style={[s.tx, { fontWeight: '800' }]}>{DIAS[i]}{i === hoje ? ' · hoje' : ''}</Text>
              <Text style={s.mu}>{fmtMin(total)}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 4, height: 40, borderRadius: 10, overflow: 'hidden' }}>
              {P[i].map((b, j) => (
                <View key={j} style={{ flex: b.min, backgroundColor: cor(b.m), justifyContent: 'center', paddingHorizontal: 6 }}>
                  <Text numberOfLines={1} style={{ color: escura(cor(b.m)) ? C.navy : '#fff', fontSize: 12, fontWeight: '700' }}>{b.m}</Text>
                </View>
              ))}
            </View>
          </View>
        );
      })}

      {d.p.ed ? (
        <>
          <Text style={s.h2}>Conteúdo do edital</Text>
          <Card>
            {d.p.ed.map((x, i) => (
              <View key={x.nome} style={{ paddingVertical: 10, borderBottomWidth: i < d.p.ed.length - 1 ? 1 : 0, borderBottomColor: C.ln }}>
                <View style={[s.row, s.sp]}><Text style={[s.tx, { fontWeight: '800', flex: 1 }]}>{x.nome}</Text><Text style={s.small}>peso {x.peso}</Text></View>
                {x.assuntos && x.assuntos.length ? <Text style={[s.small, { marginTop: 4 }]}>{x.assuntos.join(' · ')}</Text> : null}
              </View>
            ))}
          </Card>
        </>
      ) : null}

      <Text style={s.h2}>Gerar plano pelo edital</Text>
      <Text style={[s.mu, { marginBottom: 8 }]}>Cole o conteúdo programático. A IA separa matérias, pesos e assuntos e refaz o plano.</Text>
      <TextInput style={[s.input, { minHeight: 120, paddingTop: 12, textAlignVertical: 'top' }]} multiline value={texto} onChangeText={setTexto}
        placeholder="Ex.: LÍNGUA PORTUGUESA: interpretação de texto… NOÇÕES DE INFORMÁTICA…" placeholderTextColor={C.mu} />
      <View style={[s.row, { marginTop: 10 }]}>
        <Btn kind="gold" title={lendo ? 'Lendo…' : 'Ler edital'} onPress={lerEdital} disabled={lendo} style={{ flex: 1 }} />
        <Btn kind="ghost" title="Voltar ao padrão" onPress={() => set((ant) => ({ ...ant, p: { ...ant.p, mats: null, ed: null } }))} style={{ flex: 1 }} />
      </View>
      {erro ? <CaixaIA texto={erro} /> : null}
    </View>
  );
}
