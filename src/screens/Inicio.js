import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { chaveDia, DIAS, diasAte, fmtMin, materias, minutosSemana, pct, plano, sequencia, totais } from '../lib/dados';
import { Anel, Btn, C, CaixaIA, Card, s, Topo } from '../ui';

export default function Inicio({ d, set, st, go }) {
  const P = plano(d, st), dia = new Date().getDay(), blocos = P[dia], k = chaveDia();
  const marcados = d.hoje[k] || {};
  const meta = Math.round(P.reduce((a, b) => a + b.reduce((c, x) => c + x.min, 0), 0) / 60);
  const feitas = Math.round(minutosSemana(d) / 6) / 10;
  const faltam = diasAte(d.p.data);
  const [acertos, total] = totais(st);
  const fraca = materias(d).filter((m) => pct(st, m) != null && st[m][1] >= 5).sort((a, b) => pct(st, a) - pct(st, b))[0];
  const concluidos = blocos.filter((_, i) => marcados[i]).length;

  const marcar = (i) => set((ant) => {
    const hoje = { ...(ant.hoje[k] || {}), [i]: !(ant.hoje[k] || {})[i] };
    const minutos = blocos.reduce((a, b, j) => a + (hoje[j] ? b.min : 0), 0);
    return { ...ant, hoje: { ...ant.hoje, [k]: hoje }, min: { ...ant.min, [k]: minutos } };
  });

  return (
    <View>
      <Topo>
        <View style={[s.row, s.sp]}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.topMu, fontSize: 14 }}>{d.p.cargo || 'Cargo não definido'} · {d.p.area} · {d.p.banca}</Text>
            <Text style={{ color: C.gold, fontSize: 40, fontWeight: '800', letterSpacing: -1, marginVertical: 2 }}>
              {faltam == null ? '—' : `${faltam} ${faltam === 1 ? 'dia' : 'dias'}`}
            </Text>
            <Text style={{ color: C.topMu, fontSize: 14 }}>{faltam == null ? 'Defina a data da prova no perfil.' : 'até a prova.'} Horas da semana ao lado.</Text>
          </View>
          <Anel valor={feitas} meta={meta} grande={`${feitas}h`} sub={`de ${meta}h`} />
        </View>
      </Topo>

      <Text style={s.h1}>Bons estudos hoje</Text>
      <Text style={s.mu}>{concluidos} de {blocos.length} blocos concluídos · {DIAS[dia]}</Text>
      <Card style={{ marginTop: 12, paddingVertical: 4 }}>
        {blocos.map((b, i) => (
          <Pressable key={i} accessibilityRole="checkbox" accessibilityState={{ checked: !!marcados[i] }} onPress={() => marcar(i)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: i < blocos.length - 1 ? 1 : 0, borderBottomColor: C.ln }}>
            <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: marcados[i] ? C.gold : C.ln, backgroundColor: marcados[i] ? C.gold : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              {marcados[i] ? <Text style={{ color: C.navy, fontWeight: '900' }}>✓</Text> : null}
            </View>
            <Text style={[s.tx, { fontWeight: '600', flex: 1, color: marcados[i] ? C.mu : C.tx, textDecorationLine: marcados[i] ? 'line-through' : 'none' }]}>{b.m}</Text>
            <Text style={s.mu}>{fmtMin(b.min)}</Text>
          </Pressable>
        ))}
      </Card>

      <Text style={s.h2}>Seu ritmo</Text>
      <View style={s.row}>
        {[[sequencia(d), 'dias seguidos'], [total, 'questões feitas'], [total ? `${Math.round((acertos / total) * 100)}%` : '–', 'de acerto']].map(([v, l]) => (
          <Card key={l} style={{ flex: 1, padding: 12 }}>
            <Text style={{ color: C.tx, fontSize: 24, fontWeight: '800' }}>{v}</Text>
            <Text style={s.small}>{l}</Text>
          </Card>
        ))}
      </View>

      {fraca ? (
        <CaixaIA titulo="Seu ponto fraco" texto={`${fraca} tem ${pct(st, fraca)}% de acerto. O plano da semana já dá mais tempo para ela.`}>
          <Btn kind="gold" small title={`Treinar ${fraca}`} onPress={() => go('questoes', { m: fraca })} style={{ marginTop: 10, alignSelf: 'flex-start' }} />
        </CaixaIA>
      ) : null}
      {!total ? (
        <CaixaIA titulo="Primeiro passo" texto="Resolva algumas questões para o app medir seu desempenho e ajustar o plano.">
          <Btn kind="gold" small title="Ir para as questões" onPress={() => go('questoes')} style={{ marginTop: 10, alignSelf: 'flex-start' }} />
        </CaixaIA>
      ) : null}
    </View>
  );
}
