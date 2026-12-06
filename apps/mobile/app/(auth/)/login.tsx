'use client';

import { View, Text, StyleSheet, SafeAreaView, ScrollView, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useColorScheme } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { supabase } from '@cinefolify/api/supabase-client';

export default function LoginScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Erro', 'Preencha todos os campos');
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      Alert.alert('Erro', error.message);
    } else {
      router.replace('/(tabs)');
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
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#1A1816' : '#FAF8F5' }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={[styles.title, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}>
            Cinefolify
          </Text>
          <Text style={[styles.subtitle, { color: isDark ? '#9A938A' : '#6B6560' }]}>
            Entre na sua conta
          </Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}>Email</Text>
            <TextInput
              style={[styles.input, { color: isDark ? '#F0EDE8' : '#1C1A18', backgroundColor: isDark ? '#23201D' : '#FFFFFF' }]}
              placeholder="seu@email.com"
              placeholderTextColor={isDark ? '#9A938A' : '#6B6560'}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: isDark ? '#F0EDE8' : '#1C1A18' }]}>Senha</Text>
            <TextInput
              style={[styles.input, { color: isDark ? '#F0EDE8' : '#1C1A18', backgroundColor: isDark ? '#23201D' : '#FFFFFF' }]}
              placeholder="••••••••"
              placeholderTextColor={isDark ? '#9A938A' : '#6B6560'}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="password"
            />
          </View>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: isDark ? '#D49A6A' : '#C47A4A' }]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>{loading ? 'Entrando...' : 'Entrar'}</Text>
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={[styles.dividerLine, { backgroundColor: isDark ? '#3A3530' : '#E8E2DC' }]} />
            <Text style={[styles.dividerText, { color: isDark ? '#9A938A' : '#6B6560' }]}>ou</Text>
            <View style={[styles.dividerLine, { backgroundColor: isDark ? '#3A3530' : '#E8E2DC' }]} />
          </View>

          <TouchableOpacity
            style={[styles.buttonOutline, { borderColor: isDark ? '#D49A6A' : '#C47A4A' }]}
            onPress={handleGoogleLogin}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Ionicons name="logo-google" size={24} color={isDark ? '#D49A6A' : '#C47A4A'} />
            <Text style={[styles.buttonOutlineText, { color: isDark ? '#D49A6A' : '#C47A4A' }]}>
              Continuar com Google
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.forgotPassword}
            onPress={() => Alert.alert('Recuperar senha', 'Funcionalidade em desenvolvimento')}
          >
            <Text style={[styles.forgotPasswordText, { color: isDark ? '#9A938A' : '#6B6560' }]}>
              Esqueci minha senha
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: isDark ? '#9A938A' : '#6B6560' }]}>
            Não tem conta?{' '}
          </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
            <Text style={[styles.linkText, { color: isDark ? '#D49A6A' : '#C47A4A' }]}>Cadastre-se</Text>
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
  title: { fontFamily: 'Syne_700Bold', fontSize: 36, letterSpacing: -0.5 },
  subtitle: { fontFamily: 'DM_Sans_400Regular', fontSize: 16, marginTop: 8 },
  form: { width: '100%', gap: 20 },
  inputGroup: { gap: 8 },
  label: { fontFamily: 'DM_Sans_500Medium', fontSize: 14 },
  input: {
    fontFamily: 'DM_Sans_400Regular',
    fontSize: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8E2DC',
  },
  button: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: { fontFamily: 'DM_Sans_600SemiBold', fontSize: 16, color: '#FAF8F5' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 8 },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontFamily: 'DM_Sans_400Regular', fontSize: 14 },
  buttonOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  buttonOutlineText: { fontFamily: 'DM_Sans_600SemiBold', fontSize: 16 },
  forgotPassword: { alignItems: 'center', marginTop: 8 },
  forgotPasswordText: { fontFamily: 'DM_Sans_400Regular', fontSize: 14 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 24, gap: 4 },
  footerText: { fontFamily: 'DM_Sans_400Regular', fontSize: 14 },
  linkText: { fontFamily: 'DM_Sans_600SemiBold', fontSize: 14 },
});