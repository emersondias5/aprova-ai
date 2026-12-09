import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { sb } from '../lib/supabase';
import { AREAS, BANCAS, ia } from '../lib/dados';
import { Btn, C, Card, Chips, s, Topo } from '../ui';

// Data no formato do Brasil (DD/MM/AAAA) <-> AAAA-MM-DD
const paraBR = (iso) => (iso ? iso.split('-').reverse().join('/') : '');
function paraISO(br) {
  const m = br.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const [, dd, mm, aa] = m.map(Number), dt = new Date(aa, mm - 1, dd);
  if (dt.getMonth() !== mm - 1 || dt.getDate() !== dd) return null;
  return `${aa}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
}
const mascara = (t) => { const n = t.replace(/\D/g, '').slice(0, 8); return [n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter(Boolean).join('/'); };

export default function Perfil({ d, set, user, go, avisar }) {
  const [area, setArea] = useState(d.p.area);
  const [cargo, setCargo] = useState(d.p.cargo);
  const [banca, setBanca] = useState(d.p.banca);
  const [data, setData] = useState(paraBR(d.p.data));
  const [horas, setHoras] = useState(d.p.horas);
  const [erroData, setErroData] = useState('');
  const [excluindo, setExcluindo] = useState(false);
  const [conf, setConf] = useState('');
  const [msgExc, setMsgExc] = useState('');
  const [ocupado, setOcupado] = useState(false);

  function salvar() {
    const iso = data ? paraISO(data) : '';
    if (iso === null) return setErroData('Use o formato DD/MM/AAAA, por exemplo 18/04/2027.');
    setErroData('');
    set((ant) => ({ ...ant, p: { ...ant.p, area, cargo: cargo.trim().slice(0, 60), banca, data: iso, horas, mats: area !== ant.p.area ? null : ant.p.mats, ed: area !== ant.p.area ? null : ant.p.ed } }));
    avisar(`Plano refeito para ${area}`); go('inicio');
  }

  async function excluir() {
    if (conf.trim().toUpperCase() !== 'EXCLUIR') return setMsgExc('Digite EXCLUIR para confirmar.');
    setOcupado(true); setMsgExc('');
    try { await ia({ acao: 'excluir_conta' }); await sb.auth.signOut(); }
    catch (e) { setMsgExc(e.message); setOcupado(false); }
  }

  return (
    <View>
      <Topo><Text style={{ color: C.topMu, fontSize: 14 }}>Tudo no app se ajusta a partir daqui</Text></Topo>
      <Text style={s.h1}>Meu concurso</Text>
      <Text style={s.label}>Área</Text>
      <Chips items={Object.keys(AREAS)} value={area} onChange={setArea} />
      <Text style={s.label}>Cargo desejado</Text>
      <TextInput style={s.input} value={cargo} onChangeText={setCargo} maxLength={60} placeholder="Ex.: Técnico Judiciário" placeholderTextColor={C.mu} />
      <Text style={s.label}>Banca</Text>
      <Chips items={BANCAS} value={banca} onChange={setBanca} />
      <View style={[s.row, { alignItems: 'flex-start' }]}>
        <View style={{ flex: 1 }}>
          <Text style={s.label}>Data da prova</Text>
          <TextInput style={s.input} value={data} onChangeText={(t) => setData(mascara(t))} keyboardType="number-pad" placeholder="DD/MM/AAAA" placeholderTextColor={C.mu} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.label}>Horas por dia</Text>
          <View style={s.row}>
            <Btn kind="ghost" small title="−" onPress={() => setHoras((h) => Math.max(1, h - 0.5))} style={{ width: 44 }} />
            <Text style={[s.tx, { fontWeight: '800', minWidth: 40, textAlign: 'center' }]}>{String(horas).replace('.', ',')}h</Text>
            <Btn kind="ghost" small title="+" onPress={() => setHoras((h) => Math.min(10, h + 0.5))} style={{ width: 44 }} />
          </View>
        </View>
      </View>
      {erroData ? <Text style={[s.small, { color: C.bad, marginTop: 6 }]}>{erroData}</Text> : null}
      <Btn kind="gold" title="Salvar e refazer meu plano" onPress={salvar} style={{ marginTop: 20 }} />

      <Text style={s.h2}>Conta</Text>
      <Card>
        <Text style={[s.small, { marginBottom: 12 }]}>Conectado como {user ? user.email : ''}</Text>
        <Btn kind="ghost" title="Sair" onPress={() => sb.auth.signOut()} />
        {!excluindo ? (
          <Btn kind="ghost" color={C.bad} title="Excluir minha conta" onPress={() => setExcluindo(true)} style={{ marginTop: 10 }} />
        ) : (
          <View style={{ marginTop: 16 }}>
            <Text style={[s.tx, { fontWeight: '800' }]}>Excluir sua conta?</Text>
            <Text style={[s.mu, { marginVertical: 6 }]}>Isso apaga para sempre seu perfil, respostas, favoritos e questões geradas. Para confirmar, digite EXCLUIR.</Text>
            <TextInput style={s.input} value={conf} onChangeText={setConf} autoCapitalize="characters" autoCorrect={false} accessibilityLabel="Digite EXCLUIR" />
            {msgExc ? <Text style={[s.small, { color: C.bad, marginTop: 6 }]}>{msgExc}</Text> : null}
            <View style={[s.row, { marginTop: 12 }]}>
              <Btn kind="ghost" title="Cancelar" onPress={() => { setExcluindo(false); setConf(''); setMsgExc(''); }} style={{ flex: 1 }} />
              <Btn kind="bad" title={ocupado ? 'Excluindo…' : 'Excluir'} disabled={ocupado} onPress={excluir} style={{ flex: 1 }} />
            </View>
          </View>
        )}
      </Card>
    </View>
  );
}
