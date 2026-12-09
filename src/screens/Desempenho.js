import React from 'react';
import { Text, View } from 'react-native';
import { materias, pct, totais } from '../lib/dados';
import { Anel, Barra, Btn, C, Card, s, Topo } from '../ui';

export default function Desempenho({ d, Q, st, go }) {
  const L = materias(d).map((m) => [m, pct(st, m)]);
  const [acertos, total] = totais(st), g = total ? Math.round((acertos / total) * 100) : 0;
  const fracas = L.filter((x) => x[1] != null).sort((a, b) => a[1] - b[1]).slice(0, 2);

  const porAssunto = {};
  Q.forEach((q) => { const h = d.h[q.id]; if (!h) return; const k = `${q.m}|${q.s}`; porAssunto[k] = porAssunto[k] || [0, 0]; porAssunto[k][1]++; if (!h.ok) porAssunto[k][0]++; });
  const piores = Object.entries(porAssunto).filter((x) => x[1][0]).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1] || b[1][0] - a[1][0]).slice(0, 4);

  return (
    <View>
      <Topo>
        <View style={[s.row, s.sp]}>
          <View>
            <Text style={{ color: C.topMu }}>Acerto geral</Text>
            <Text style={{ color: C.gold, fontSize: 40, fontWeight: '800' }}>{total ? `${g}%` : '–'}</Text>
            <Text style={{ color: C.topMu }}>{acertos} acertos em {total} questões</Text>
          </View>
          <Anel valor={g} meta={100} grande={total ? `${g}%` : '–'} sub="meta 80%" />
        </View>
      </Topo>
      <Text style={s.h1}>Desempenho por matéria</Text>
      <Text style={[s.mu, { marginTop: 4 }]}>A linha de referência é 80% de acerto.</Text>
      <Card style={{ marginTop: 12 }}>
        {L.map(([m, p]) => (
          <View key={m} style={[s.row, { paddingVertical: 9 }]}>
            <Text style={[s.tx, { width: 130, fontSize: 14, fontWeight: '600' }]}>{m}</Text>
            <Barra pct={p} />
            <Text style={{ width: 46, textAlign: 'right', fontWeight: '800', color: C.tx }}>{p == null ? '–' : `${p}%`}</Text>
          </View>
        ))}
      </Card>

      <Text style={s.h2}>Assuntos em que você mais erra</Text>
      {piores.length ? (
        <Card style={{ paddingVertical: 4 }}>
          {piores.map(([k, v], i) => {
            const [m, a] = k.split('|');
            return (
              <View key={k} style={[s.row, { paddingVertical: 10, borderBottomWidth: i < piores.length - 1 ? 1 : 0, borderBottomColor: C.ln }]}>
                <View style={{ flex: 1 }}><Text style={[s.tx, { fontWeight: '600' }]}>{a}</Text><Text style={s.small}>{m} · {v[0]} de {v[1]} erradas</Text></View>
                <Btn kind="ghost" small title="Treinar" onPress={() => go('questoes', { m, s: a })} />
              </View>
            );
          })}
        </Card>
      ) : <Card><Text style={s.mu}>Resolva questões na aba Questões para ver aqui os assuntos que precisam de revisão.</Text></Card>}

      {fracas.length ? (
        <>
          <Text style={s.h2}>Revise primeiro</Text>
          {fracas.map(([m, p]) => (
            <Card key={m} style={[s.row, s.sp]}>
              <View style={{ flex: 1 }}><Text style={[s.tx, { fontWeight: '800' }]}>{m}</Text><Text style={s.small}>{p}% de acerto · {st[m][1]} questões</Text></View>
              <Btn small title="Treinar" onPress={() => go('questoes', { m })} />
            </Card>
          ))}
        </>
      ) : null}
    </View>
  );
}
