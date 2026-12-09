import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { sb, SITE_URL } from '../lib/supabase';
import { Btn, C, Card, s, Topo } from '../ui';

const TITULO = { entrar: 'Entrar', criar: 'Criar conta', esqueci: 'Recuperar senha' };
const BOTAO = { entrar: 'Entrar', criar: 'Criar conta', esqueci: 'Enviar link por e-mail' };

function traduzir(t) {
  if (/Invalid login/i.test(t)) return 'E-mail ou senha incorretos.';
  if (/not confirmed/i.test(t)) return 'Confirme seu e-mail antes de entrar (veja a caixa de entrada e o spam).';
  if (/already registered/i.test(t)) return 'Esse e-mail já tem conta. Tente entrar.';
  if (/rate limit/i.test(t)) return 'Muitas tentativas. Espere alguns minutos.';
  return 'Não deu certo: ' + t;
}

export default function Login() {
  const [modo, setModo] = useState('entrar');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [msg, setMsg] = useState('');
  const [ocupado, setOcupado] = useState(false);

  async function enviar() {
    const em = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(em)) return setMsg('Digite um e-mail válido.');
    if (modo === 'criar' && senha.length < 8) return setMsg('A senha precisa ter pelo menos 8 caracteres.');
    if (modo === 'entrar' && !senha) return setMsg('Digite sua senha.');
    setOcupado(true); setMsg('Aguarde…');
    try {
      let r;
      if (modo === 'entrar') r = await sb.auth.signInWithPassword({ email: em, password: senha });
      else if (modo === 'criar') {
        r = await sb.auth.signUp({ email: em, password: senha, options: { emailRedirectTo: SITE_URL } });
        if (!r.error && !r.data.session) { setModo('entrar'); setMsg('Conta criada! Abra o e-mail de confirmação e depois entre aqui.'); return; }
      } else {
        r = await sb.auth.resetPasswordForEmail(em, { redirectTo: SITE_URL });
        if (!r.error) { setModo('entrar'); setMsg('Se esse e-mail tiver conta, enviamos um link para criar uma nova senha.'); return; }
      }
      if (r.error) setMsg(traduzir(r.error.message || ''));
      else setMsg('');
    } catch (e) {
      setMsg('Sem conexão. Verifique a internet e tente de novo.');
    } finally { setOcupado(false); }
  }

  const trocar = (m) => { setModo(m); setMsg(''); };

  return (
    <View>
      <Topo><Text style={{ color: C.topMu, fontSize: 14 }}>Sua preparação para concursos, com plano, questões e IA</Text></Topo>
      <Text style={s.h1}>{TITULO[modo]}</Text>
      <Card style={{ marginTop: 12 }}>
        <Text style={[s.label, { marginTop: 0 }]}>E-mail</Text>
        <TextInput style={s.input} value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false}
          keyboardType="email-address" textContentType="emailAddress" autoComplete="email" />
        {modo !== 'esqueci' ? (
          <>
            <Text style={s.label}>Senha</Text>
            <TextInput style={s.input} value={senha} onChangeText={setSenha} secureTextEntry
              textContentType={modo === 'criar' ? 'newPassword' : 'password'} onSubmitEditing={enviar} />
            {modo === 'criar' ? <Text style={[s.small, { marginTop: 6 }]}>Mínimo de 8 caracteres.</Text> : null}
          </>
        ) : null}
        <Btn kind="gold" title={BOTAO[modo]} onPress={enviar} disabled={ocupado} style={{ marginTop: 18 }} />
        {msg ? <Text style={[s.mu, { marginTop: 12 }]} accessibilityLiveRegion="polite">{msg}</Text> : null}
      </Card>
      <View style={[s.row, { marginTop: 12 }]}>
        {modo === 'entrar' ? (
          <>
            <Btn kind="ghost" title="Criar conta" onPress={() => trocar('criar')} style={{ flex: 1 }} />
            <Btn kind="ghost" title="Esqueci a senha" onPress={() => trocar('esqueci')} style={{ flex: 1 }} />
          </>
        ) : <Btn kind="ghost" title="Voltar para entrar" onPress={() => trocar('entrar')} style={{ flex: 1 }} />}
      </View>
    </View>
  );
}
