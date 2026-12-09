import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Svg, { Circle, Path } from 'react-native-svg';
import { sb } from './lib/supabase';
import { carregar, estatisticas, favoritar, registrarResposta, salvarPerfil } from './lib/dados';
import { Btn, C, Card, s } from './ui';
import Login from './screens/Login';
import Inicio from './screens/Inicio';
import Plano from './screens/Plano';
import Questoes from './screens/Questoes';
import Simulado from './screens/Simulado';
import Desempenho from './screens/Desempenho';
import Perfil from './screens/Perfil';

const TABS = [
  ['inicio', 'Início', 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z'],
  ['plano', 'Plano', 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4'],
  ['questoes', 'Questões', 'M9 9a3 3 0 1 1 4 2.8c-.6.3-1 .9-1 1.6V15M12 18.5v.1M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z'],
  ['simulado', 'Simulado', 'M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 9v4l3 2M9 2h6'],
  ['desempenho', 'Desempenho', 'M4 20V10M10 20V4M16 20v-7M22 20H2'],
];

const Icone = ({ d, cor }) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d={d} />
  </Svg>
);

const Selo = () => (
  <Svg width={28} height={28} viewBox="0 0 32 32">
    <Circle cx={16} cy={16} r={15} fill={C.gold} />
    <Circle cx={16} cy={16} r={11} fill="none" stroke={C.navy} strokeWidth={1.5} />
    <Path d="M10.5 16.5l3.8 3.8 7.4-8" fill="none" stroke={C.navy} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export default function App() {
  const [user, setUser] = useState(null);
  const [pronto, setPronto] = useState(false); // sessão verificada
  const [d, setD] = useState(null);
  const [Q, setQ] = useState([]);
  const [erro, setErro] = useState('');
  const [tab, setTab] = useState('inicio');
  const [filtroInicial, setFiltroInicial] = useState(null);
  const [toast, setToast] = useState('');
  const scroll = useRef(null);
  const toastT = useRef(null);
  const saveT = useRef(null);

  const avisar = useCallback((m) => {
    clearTimeout(toastT.current); setToast(m);
    toastT.current = setTimeout(() => setToast(''), 3500);
  }, []);

  const abrir = useCallback(async (u) => {
    setErro(''); setD(null);
    try {
      const r = await carregar(u.id);
      setQ(r.Q); setD(r.d); setTab(r.novoUsuario ? 'perfil' : 'inicio');
      if (r.novoUsuario) avisar('Bem-vindo! Comece contando qual é o seu concurso.');
    } catch (e) { setErro(String((e && (e.message || e.code)) || e)); }
  }, [avisar]);

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => {
      const u = data.session && data.session.user;
      setUser(u || null); setPronto(true); if (u) abrir(u);
    });
    const { data: sub } = sb.auth.onAuthStateChange((ev, ses) => {
      const u = ses && ses.user;
      setUser((ant) => {
        if (u && (!ant || ant.id !== u.id)) setTimeout(() => abrir(u), 0);
        if (!u) { setD(null); setQ([]); }
        return u || null;
      });
    });
    return () => sub.subscription.unsubscribe();
  }, [abrir]);

  // Atualiza os dados e salva o perfil na nuvem (com pequena espera).
  const dRef = useRef(null);
  useEffect(() => { dRef.current = d; }, [d]);
  const set = useCallback((fn) => {
    setD((ant) => (typeof fn === 'function' ? fn(ant) : { ...ant, ...fn }));
    clearTimeout(saveT.current);
    saveT.current = setTimeout(async () => {
      const { data } = await sb.auth.getUser();
      if (data.user && dRef.current) salvarPerfil(data.user.id, dRef.current).catch(() => avisar('Não consegui salvar. Verifique a internet.'));
    }, 800);
  }, [avisar]);

  const responder = useCallback((q, r, origem) => {
    const ok = r === q.c, agora = new Date();
    setD((ant) => ({
      ...ant,
      resp: [...ant.resp, { q: q.id, m: q.m, ok, t: agora.getTime() }],
      h: { ...ant.h, [q.id]: { r, ok, d: agora.toLocaleDateString('pt-BR') } },
    }));
    registrarResposta(q.id, r, origem).catch(() => avisar('Não consegui salvar a resposta. Verifique a internet.'));
  }, [avisar]);

  const alternarFavorito = useCallback((q) => {
    const on = !(d && d.fav[q.id]);
    setD((ant) => { const fav = { ...ant.fav }; if (on) fav[q.id] = 1; else delete fav[q.id]; return { ...ant, fav }; });
    favoritar(q.id, on).catch(() => avisar('Não consegui salvar o favorito.'));
  }, [d, avisar]);

  const go = useCallback((t, filtro) => {
    setFiltroInicial(filtro || null); setTab(t);
    if (scroll.current) scroll.current.scrollTo({ y: 0, animated: false });
  }, []);

  const st = useMemo(() => (d ? estatisticas(d.resp) : {}), [d]);

  let conteudo;
  if (!pronto) conteudo = <ActivityIndicator color={C.gold} style={{ marginTop: 60 }} />;
  else if (!user) conteudo = <Login avisar={avisar} />;
  else if (erro) {
    conteudo = (
      <Card>
        <Text style={[s.tx, { fontWeight: '800' }]}>Não consegui carregar seus dados.</Text>
        <Text style={[s.mu, { marginVertical: 8 }]}>Verifique a internet e tente de novo.</Text>
        <Text style={[s.small, { color: C.bad, marginBottom: 12 }]}>Detalhe: {erro}</Text>
        <Btn kind="gold" title="Tentar de novo" onPress={() => abrir(user)} />
      </Card>
    );
  } else if (!d) conteudo = <View style={{ marginTop: 60, alignItems: 'center' }}><ActivityIndicator color={C.gold} /><Text style={[s.mu, { marginTop: 12 }]}>Carregando seus dados…</Text></View>;
  else {
    const props = { d, set, Q, setQ, st, go, avisar, user, responder, alternarFavorito, filtroInicial };
    conteudo = {
      inicio: <Inicio {...props} />, plano: <Plano {...props} />, questoes: <Questoes key={JSON.stringify(filtroInicial)} {...props} />,
      simulado: <Simulado {...props} />, desempenho: <Desempenho {...props} />, perfil: <Perfil {...props} />,
    }[tab];
  }

  const comAbas = user && d && !erro;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView edges={['top']} style={{ flex: 0, backgroundColor: C.navy }} />
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={{ backgroundColor: C.navy, paddingHorizontal: 18, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={s.row}>
            <Selo />
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 19, letterSpacing: -0.3 }}>APROVA <Text style={{ color: C.gold }}>AI</Text></Text>
          </View>
          {comAbas ? (
            <Pressable accessibilityLabel="Meu perfil e concurso" onPress={() => go('perfil')}
              style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center' }}>
              <Icone cor="#fff" d="M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
            </Pressable>
          ) : null}
        </View>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, paddingTop: 18, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
            {conteudo}
          </ScrollView>
        </KeyboardAvoidingView>
        {toast ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: 20, right: 20, bottom: comAbas ? 96 : 30, backgroundColor: C.navy, borderRadius: 12, padding: 12 }}>
            <Text style={{ color: '#fff', fontWeight: '600', textAlign: 'center' }}>{toast}</Text>
          </View>
        ) : null}
        {comAbas ? (
          <SafeAreaView edges={['bottom']} style={{ backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.ln }}>
            <View style={{ flexDirection: 'row' }}>
              {TABS.map(([id, nome, ic]) => {
                const on = tab === id;
                return (
                  <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => go(id)}
                    style={{ flex: 1, alignItems: 'center', paddingTop: 8, paddingBottom: 6, minHeight: 56 }}>
                    <Icone d={ic} cor={on ? C.gold2 : C.mu} />
                    <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: '600', color: on ? C.tx : C.mu, marginTop: 3 }}>{nome}</Text>
                  </Pressable>
                );
              })}
            </View>
          </SafeAreaView>
        ) : null}
      </View>
    </SafeAreaProvider>
  );
}

