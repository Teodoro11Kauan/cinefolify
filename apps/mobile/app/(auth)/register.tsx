'use client';

import { View, Text, Image, StyleSheet, SafeAreaView, ScrollView, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useColorScheme } from 'react-native';
import { useRouter, Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { supabase } from '@cinefolify/api/supabase-client';

export default function RegisterScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!username || !email || !password || !confirmPassword) {
      Alert.alert('Erro', 'Preencha todos os campos');
      return;
    }
    if (username.length < 3) {
      Alert.alert('Erro', 'Nome de usuário deve ter pelo menos 3 caracteres');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Erro', 'Senhas não coincidem');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Erro', 'Senha deve ter pelo menos 8 caracteres');
      return;
    }
    setLoading(true);
    // O profile é criado pelo trigger on_auth_user_created a partir desses metadados
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username, display_name: username } },
    });
    setLoading(false);
    if (error) {
      Alert.alert('Erro', error.message);
    } else if (data.user) {
      Alert.alert('Sucesso', 'Conta criada! Verifique seu email para confirmar.');
      router.replace('/(auth)/login' as Href);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: 'cinefolify://auth-callback' },
    });
    setLoading(false);
    if (error) Alert.alert('Erro', error.message);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#1B1B1E' : '#F9FBF2' }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Image
            source={isDark ? require('../../assets/brand/logotype-ivory.png') : require('../../assets/brand/logotype-charcoal.png')}
            style={styles.logo}
            resizeMode="contain"
            accessibilityRole="image"
            accessibilityLabel="Cinefolify"
          />
          <Text style={[styles.subtitle, { color: isDark ? '#8A90A0' : '#646B7D' }]}>
            Crie sua conta
          </Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: isDark ? '#EFF1E6' : '#373F51' }]}>Nome de usuário</Text>
            <TextInput
              style={[styles.input, { color: isDark ? '#EFF1E6' : '#373F51', backgroundColor: isDark ? '#262A33' : '#FFFFFF' }]}
              placeholder="@usuario"
              placeholderTextColor={isDark ? '#8A90A0' : '#646B7D'}
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoComplete="username"
              maxLength={30}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: isDark ? '#EFF1E6' : '#373F51' }]}>Email</Text>
            <TextInput
              style={[styles.input, { color: isDark ? '#EFF1E6' : '#373F51', backgroundColor: isDark ? '#262A33' : '#FFFFFF' }]}
              placeholder="seu@email.com"
              placeholderTextColor={isDark ? '#8A90A0' : '#646B7D'}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: isDark ? '#EFF1E6' : '#373F51' }]}>Senha</Text>
            <TextInput
              style={[styles.input, { color: isDark ? '#EFF1E6' : '#373F51', backgroundColor: isDark ? '#262A33' : '#FFFFFF' }]}
              placeholder="•••••••• (mín. 8)"
              placeholderTextColor={isDark ? '#8A90A0' : '#646B7D'}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="new-password"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: isDark ? '#EFF1E6' : '#373F51' }]}>Confirmar senha</Text>
            <TextInput
              style={[styles.input, { color: isDark ? '#EFF1E6' : '#373F51', backgroundColor: isDark ? '#262A33' : '#FFFFFF' }]}
              placeholder="••••••••"
              placeholderTextColor={isDark ? '#8A90A0' : '#646B7D'}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              autoComplete="new-password"
            />
          </View>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: isDark ? '#F4743B' : '#F4743B' }]}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>{loading ? 'Criando...' : 'Criar conta'}</Text>
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={[styles.dividerLine, { backgroundColor: isDark ? '#343946' : '#E3E6DA' }]} />
            <Text style={[styles.dividerText, { color: isDark ? '#8A90A0' : '#646B7D' }]}>ou</Text>
            <View style={[styles.dividerLine, { backgroundColor: isDark ? '#343946' : '#E3E6DA' }]} />
          </View>

          <TouchableOpacity
            style={[styles.buttonOutline, { borderColor: isDark ? '#F4743B' : '#F4743B' }]}
            onPress={handleGoogleLogin}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Ionicons name="logo-google" size={24} color={isDark ? '#F4743B' : '#F4743B'} />
            <Text style={[styles.buttonOutlineText, { color: isDark ? '#F4743B' : '#F4743B' }]}>
              Continuar com Google
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: isDark ? '#8A90A0' : '#646B7D' }]}>
            Já tem conta?{' '}
          </Text>
          <TouchableOpacity onPress={() => router.replace('/(auth)/login' as Href)}>
            <Text style={[styles.linkText, { color: isDark ? '#F4743B' : '#F4743B' }]}>Entre</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flexGrow: 1, padding: 24, justifyContent: 'center', paddingBottom: 40 },
  header: { alignItems: 'center', marginBottom: 40 },
  logo: { width: 184, height: 104 }, // proporção do logotipo: 1384x784
  title: { fontFamily: 'Comfortaa_700Bold', fontSize: 36, letterSpacing: -0.5 },
  subtitle: { fontFamily: 'Poppins_400Regular', fontSize: 16, marginTop: 8 },
  form: { width: '100%', gap: 20 },
  inputGroup: { gap: 8 },
  label: { fontFamily: 'Poppins_500Medium', fontSize: 14 },
  input: {
    fontFamily: 'Poppins_400Regular',
    fontSize: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E3E6DA',
  },
  button: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, color: '#1B1B1E' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 8 },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontFamily: 'Poppins_400Regular', fontSize: 14 },
  buttonOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  buttonOutlineText: { fontFamily: 'Poppins_600SemiBold', fontSize: 16 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 24, gap: 4 },
  footerText: { fontFamily: 'Poppins_400Regular', fontSize: 14 },
  linkText: { fontFamily: 'Poppins_600SemiBold', fontSize: 14 },
});