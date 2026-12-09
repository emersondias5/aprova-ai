import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';

export const C = {
  navy: '#0d1b3d',
  gold: '#c9a227',
  gold2: '#8a6d0f',
  bg: '#ffffff',
  soft: '#f1f3f8',
  ln: '#dfe3ec',
  tx: '#0d1b3d',
  mu: '#56607a',
  ok: '#1d7a46',
  bad: '#b3261e',
  topMu: '#c8d0e4',
};

export const s = StyleSheet.create({
  h1: { color: C.tx, fontSize: 28, fontWeight: '800', lineHeight: 32, letterSpacing: -0.4 },
  h2: { color: C.tx, fontSize: 19, fontWeight: '800', marginTop: 22, marginBottom: 10 },
  tx: { color: C.tx, fontSize: 16, lineHeight: 23 },
  mu: { color: C.mu, fontSize: 14, lineHeight: 20 },
  small: { color: C.mu, fontSize: 13, lineHeight: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sp: { justifyContent: 'space-between' },
  input: {
    backgroundColor: C.bg, borderWidth: 1.5, borderColor: C.ln, borderRadius: 12,
    paddingHorizontal: 12, minHeight: 48, color: C.tx, fontSize: 16,
  },
  label: { color: C.tx, fontSize: 14, fontWeight: '700', marginTop: 16, marginBottom: 6 },
});

export const Card = ({ children, style }) => (
  <View style={[{ backgroundColor: C.bg, borderWidth: 1, borderColor: C.ln, borderRadius: 16, padding: 16, marginVertical: 6 }, style]}>
    {children}
  </View>
);

export const Btn = ({ title, onPress, kind = 'navy', small, style, disabled, color }) => {
  const bg = kind === 'gold' ? C.gold : kind === 'navy' ? C.navy : kind === 'bad' ? C.bad : 'transparent';
  const fg = kind === 'gold' ? C.navy : kind === 'ghost' ? (color || C.tx) : '#fff';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        {
          backgroundColor: bg, borderRadius: 12, minHeight: small ? 44 : 48, justifyContent: 'center', alignItems: 'center',
          paddingHorizontal: small ? 14 : 18, borderWidth: kind === 'ghost' ? 1.5 : 0, borderColor: C.ln,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      <Text style={{ color: fg, fontWeight: '700', fontSize: small ? 15 : 16 }}>{title}</Text>
    </Pressable>
  );
};

export const Chip = ({ label, on, onPress }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityState={{ selected: on }}
    onPress={onPress}
    style={{ borderWidth: 1.5, borderColor: on ? C.navy : C.ln, backgroundColor: on ? C.navy : C.bg, borderRadius: 99, minHeight: 40, justifyContent: 'center', paddingHorizontal: 14, marginRight: 8, marginBottom: 8 }}
  >
    <Text style={{ color: on ? '#fff' : C.tx, fontWeight: '600', fontSize: 14 }}>{label}</Text>
  </Pressable>
);

export const Chips = ({ items, value, onChange, scroll }) => {
  const list = items.map((it) => <Chip key={it} label={it} on={value === it} onPress={() => onChange(it)} />);
  return scroll
    ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 2 }}>{list}</ScrollView>
    : <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{list}</View>;
};

// Caixa dourada de texto da IA, com **negrito** simples.
export const CaixaIA = ({ titulo = 'IA', texto, children }) => (
  <View style={{ borderLeftWidth: 4, borderLeftColor: C.gold, backgroundColor: '#faf6e8', borderRadius: 12, padding: 14, marginTop: 12 }}>
    <Text style={{ color: C.gold2, fontWeight: '800', fontSize: 14, marginBottom: 4 }}>{titulo}</Text>
    {texto ? (
      <Text style={s.tx}>
        {String(texto).split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith('**') && p.endsWith('**')
          ? <Text key={i} style={{ fontWeight: '800' }}>{p.slice(2, -2)}</Text>
          : <Text key={i}>{p}</Text>))}
      </Text>
    ) : null}
    {children}
  </View>
);

export const Anel = ({ valor, meta, grande, sub }) => {
  const r = 48, C2 = 2 * Math.PI * r, f = Math.max(0, Math.min(1, meta ? valor / meta : 0));
  return (
    <Svg width={118} height={118} viewBox="0 0 118 118">
      <Circle cx={59} cy={59} r={r} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth={11} />
      <Circle cx={59} cy={59} r={r} fill="none" stroke={C.gold} strokeWidth={11} strokeLinecap="round"
        strokeDasharray={`${C2 * f} ${C2}`} transform="rotate(-90 59 59)" />
      <SvgText x={59} y={64} textAnchor="middle" fill="#fff" fontSize={24} fontWeight="800">{grande}</SvgText>
      <SvgText x={59} y={82} textAnchor="middle" fill={C.topMu} fontSize={12}>{sub}</SvgText>
    </Svg>
  );
};

// Cabeçalho azul de cada tela.
export const Topo = ({ children }) => (
  <View style={{ backgroundColor: C.navy, paddingHorizontal: 18, paddingBottom: 18, marginHorizontal: -16, marginTop: -18, marginBottom: 18 }}>
    {children}
  </View>
);

export const Barra = ({ pct: p }) => (
  <View style={{ height: 14, backgroundColor: C.soft, borderRadius: 9, overflow: 'hidden', flex: 1 }}>
    <View style={{ height: '100%', width: `${p || 0}%`, borderRadius: 9, backgroundColor: p == null ? 'transparent' : p < 60 ? C.bad : p < 80 ? C.gold : C.ok }} />
  </View>
);
