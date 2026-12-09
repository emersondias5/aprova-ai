import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { embaralhar, materias } from '../lib/dados';
import { Anel, Btn, C, Card, Chips, s, Topo } from '../ui';
import { Alternativa } from './Questoes';

const fmt = (ms) => { const t = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

export default function Simulado({ d, set, Q, go, responder }) {
  const [n, setN] = useState('10');
  const [tempo, setTempo] = useState('2 min');
  const [sim, setSim] = useState(null);
  const [agora, setAgora] = useState(Date.now());
  const fim = useRef(false);

  const entregar = (atual) => {
    if (fim.current) return; fim.current = true;
    const QS = atual.qs.map((k) => Q[k]);
    QS.forEach((q, k) => { if (atual.r[k] != null) responder(q, atual.r[k], 'simulado'); });
    const a = atual.r.filter((r, k) => r === QS[k].c).length;
    set((ant) => ({ ...ant, ult: { a, n: QS.length, t: new Date().toLocaleDateString('pt-BR') } }));
    setSim({ ...atual, fim: true });
  };

  useEffect(() => {
    if (!sim || sim.fim) return undefined;
    const t = setInterval(() => {
      setAgora(Date.now());
      if (Date.now() >= sim.end) entregar(sim);
    }, 500);
    return () => clearInterval(t);
  }, [sim]); // eslint-disable-line react-hooks/exhaustive-deps

  const daArea = Q.filter((x) => materias(d).includes(x.m)).length;

  if (!sim) {
    return (
      <View>
        <Topo><Text style={{ color: C.topMu, fontSize: 14 }}>Prova cronometrada, sem ver as respostas até o fim</Text></Topo>
        <Text style={s.h1}>Simulado</Text>
        <Text style={[s.mu, { marginTop: 4 }]}>Sorteado do banco, priorizando as matérias da área {d.p.area} ({daArea} questões disponíveis).</Text>
        <Card style={{ marginTop: 12 }}>
          <Text style={[s.label, { marginTop: 0 }]}>Questões</Text>
          <Chips items={['5', '10', '20']} value={n} onChange={setN} />
          <Text style={s.label}>Tempo por questão</Text>
          <Chips items={['1min30', '2 min', '3 min']} value={tempo} onChange={setTempo} />
          <Btn kind="gold" title="Começar simulado" style={{ marginTop: 10 }} disabled={!Q.length} onPress={() => {
            const idx = Q.map((_, k) => k);
            const pri = embaralhar(idx.filter((k) => materias(d).includes(Q[k].m)));
            const resto = embaralhar(idx.filter((k) => !materias(d).includes(Q[k].m)));
            const qs = [...pri, ...resto].slice(0, +n);
            const porQ = { '1min30': 1.5, '2 min': 2, '3 min': 3 }[tempo];
            fim.current = false;
            setSim({ qs, i: 0, r: Array(qs.length).fill(null), end: Date.now() + qs.length * porQ * 60000 });
          }} />
        </Card>
        {d.ult ? (
          <>
            <Text style={s.h2}>Último resultado</Text>
            <Card style={[s.row]}>
              <Text style={{ fontSize: 28, fontWeight: '800', color: C.gold2 }}>{d.ult.a}/{d.ult.n}</Text>
              <Text style={s.mu}>{Math.round((d.ult.a / d.ult.n) * 100)}% de acerto em {d.ult.t}</Text>
            </Card>
          </>
        ) : null}
      </View>
    );
  }

  const QS = sim.qs.map((k) => Q[k]), total = QS.length;

  if (sim.fim) {
    const a = sim.r.filter((r, k) => r === QS[k].c).length;
    return (
      <View>
        <Topo>
          <View style={[s.row, s.sp]}>
            <View><Text style={{ color: C.topMu }}>Resultado</Text><Text style={{ color: C.gold, fontSize: 40, fontWeight: '800' }}>{a} de {total}</Text><Text style={{ color: C.topMu }}>{Math.round((a / total) * 100)}% de acerto</Text></View>
            <Anel valor={a} meta={total} grande={`${a}/${total}`} sub="questões" />
          </View>
        </Topo>
        <Text style={s.h1}>Correção</Text>
        <Card style={{ marginTop: 12, paddingVertical: 4 }}>
          {QS.map((q, k) => {
            const r = sim.r[k], ok = r === q.c;
            return (
              <View key={q.id} style={[s.row, s.sp, { paddingVertical: 10, borderBottomWidth: k < total - 1 ? 1 : 0, borderBottomColor: C.ln }]}>
                <View style={{ flex: 1 }}><Text style={[s.tx, { fontWeight: '600' }]}>{k + 1}. {q.m}</Text><Text style={s.small}>{q.s}</Text></View>
                <Text style={{ fontWeight: '700', color: ok ? C.ok : C.bad }}>{r == null ? 'Em branco' : ok ? 'Certa' : 'Errada'}</Text>
              </View>
            );
          })}
        </Card>
        <View style={[s.row, { marginTop: 16 }]}>
          <Btn title="Ver erradas" onPress={() => go('questoes', { st: 'Erradas' })} style={{ flex: 1 }} />
          <Btn kind="gold" title="Novo simulado" onPress={() => setSim(null)} style={{ flex: 1 }} />
        </View>
      </View>
    );
  }

  const q = QS[sim.i], respondidas = sim.r.filter((x) => x != null).length;
  return (
    <View>
      <Topo>
        <View style={[s.row, s.sp]}>
          <Text style={{ color: C.topMu }}>Questão {sim.i + 1} de {total}</Text>
          <Text style={{ color: C.gold, fontSize: 28, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{fmt(sim.end - agora)}</Text>
        </View>
        <View style={{ height: 6, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.15)', marginTop: 10, overflow: 'hidden' }}>
          <View style={{ height: '100%', width: `${(respondidas / total) * 100}%`, backgroundColor: C.gold }} />
        </View>
      </Topo>
      <Card>
        <Text style={[s.small, { marginBottom: 8 }]}>{q.m} · Estilo {q.b}</Text>
        <Text style={[s.tx, { fontSize: 17, fontWeight: '600', marginBottom: 14 }]}>{q.t}</Text>
        <View style={q.tp === 'ce' ? { flexDirection: 'row', gap: 10 } : null}>
          {q.o.map((_, j) => (
            <Alternativa key={j} q={q} j={j} estado={sim.r[sim.i] === j ? 'sel' : ''}
              onPress={() => setSim((x) => { const r = [...x.r]; r[x.i] = j; return { ...x, r }; })} />
          ))}
        </View>
        <View style={[s.row, { marginTop: 8 }]}>
          <Btn kind="ghost" title="Anterior" disabled={!sim.i} onPress={() => setSim((x) => ({ ...x, i: x.i - 1 }))} style={{ flex: 1 }} />
          <Btn kind={sim.i === total - 1 ? 'gold' : 'navy'} title={sim.i === total - 1 ? 'Entregar' : 'Próxima'} style={{ flex: 1 }}
            onPress={() => (sim.i === total - 1 ? entregar(sim) : setSim((x) => ({ ...x, i: x.i + 1 })))} />
        </View>
      </Card>
    </View>
  );
}
