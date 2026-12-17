import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState, type ComponentProps, type ComponentRef, type Ref } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { colors, font, radius, spacing } from '@/theme';

type Mode = 'login' | 'signup';
type InputRef = ComponentRef<typeof TextInput>;

export default function LoginScreen() {
  const { login, signUp } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [street, setStreet] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const passwordRef = useRef<InputRef>(null);
  const emailRef = useRef<InputRef>(null);

  const isSignup = mode === 'signup';

  const validate = () => {
    if (isSignup && name.trim().length < 2) return 'Skriv dit navn';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Skriv en gyldig e-mailadresse';
    if (password.length < 6) return 'Adgangskoden skal være mindst 6 tegn';
    return null;
  };

  const submit = async () => {
    const v = validate();
    setError(v);
    setInfo(null);
    if (v) return;
    setLoading(true);
    try {
      if (isSignup) {
        const result = await signUp({ email, password, name, street });
        if (result === 'confirm-email') {
          setInfo('Vi har sendt dig en e-mail. Bekræft din konto, og log så ind.');
          setMode('login');
        }
      } else {
        await login(email, password);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Noget gik galt');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setMode(isSignup ? 'login' : 'signup');
    setError(null);
    setInfo(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.card }}>
      <StatusBar style="light" />
      <View style={styles.hero}>
        <SafeAreaView edges={['top']} style={[styles.heroInner, isSignup && { paddingTop: spacing.lg, paddingBottom: spacing.xl }]}>
          <View style={styles.logo}>
            <Ionicons name="leaf" size={34} color={colors.primary} />
          </View>
          <Text style={styles.brand}>Naboudlån</Text>
          {!isSignup && <Text style={styles.tagline}>Lån af dine naboer.{'\n'}Del med dine naboer.</Text>}
        </SafeAreaView>
        <View style={[styles.blob, { top: -60, right: -50, width: 200, height: 200 }]} />
        <View style={[styles.blob, { bottom: -40, left: -30, width: 140, height: 140 }]} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          <Text style={font.h2}>{isSignup ? 'Opret konto' : 'Log ind'}</Text>
          <Text style={[font.small, { marginTop: -spacing.sm }]}>
            {isSignup ? 'Bliv en del af dit nabolag 🌱' : 'Velkommen tilbage, nabo 👋'}
          </Text>

          {info && (
            <View style={[styles.note, { backgroundColor: colors.primaryTint }]}>
              <Ionicons name="mail-outline" size={18} color={colors.primaryDark} />
              <Text style={[styles.noteText, { color: colors.primaryDark }]}>{info}</Text>
            </View>
          )}

          {isSignup && (
            <>
              <Field icon="person-outline" placeholder="Fulde navn" value={name} onChangeText={setName} autoCapitalize="words" textContentType="name" returnKeyType="next" />
              <Field icon="home-outline" placeholder="Vej (f.eks. Elmegade), valgfri" value={street} onChangeText={setStreet} autoCapitalize="words" textContentType="streetAddressLine1" returnKeyType="next" onSubmitEditing={() => emailRef.current?.focus()} />
            </>
          )}
          <Field
            ref={emailRef}
            icon="mail-outline"
            placeholder="E-mail"
            autoCapitalize="none"
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            value={email}
            onChangeText={setEmail}
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
          />
          <Field
            ref={passwordRef}
            icon="lock-closed-outline"
            placeholder="Adgangskode"
            secureTextEntry
            textContentType={isSignup ? 'newPassword' : 'password'}
            value={password}
            onChangeText={setPassword}
            returnKeyType="go"
            onSubmitEditing={submit}
          />

          {error && (
            <View style={[styles.note, { backgroundColor: colors.redSoft }]}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.red} />
              <Text style={[styles.noteText, { color: colors.red }]}>{error}</Text>
            </View>
          )}

          <Button title={isSignup ? 'Opret konto' : 'Log ind'} onPress={submit} loading={loading} style={{ marginTop: spacing.sm }} />

          <Pressable style={{ alignSelf: 'center', padding: spacing.sm }} onPress={switchMode}>
            <Text style={[font.small, { fontWeight: '600' }]}>
              {isSignup ? 'Har du allerede en konto? ' : 'Ny her? '}
              <Text style={{ color: colors.primary }}>{isSignup ? 'Log ind' : 'Opret konto'}</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

type FieldProps = TextInputProps & {
  icon: ComponentProps<typeof Ionicons>['name'];
  ref?: Ref<InputRef>;
};

function Field({ icon, ref, ...props }: FieldProps) {
  return (
    <View style={styles.field}>
      <Ionicons name={icon} size={19} color={colors.textMuted} />
      <TextInput ref={ref} style={styles.input} placeholderTextColor={colors.textFaint} {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.primary,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    overflow: 'hidden',
  },
  heroInner: { alignItems: 'center', paddingTop: spacing.xxl, paddingBottom: spacing.xxl + 8 },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  brand: { fontSize: 34, fontWeight: '800', color: '#fff', letterSpacing: -0.8 },
  tagline: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
    marginTop: spacing.sm,
    lineHeight: 22,
  },
  blob: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)' },
  form: { padding: spacing.xl, gap: spacing.lg },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: { flex: 1, fontSize: 16, color: colors.text, height: '100%' },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  noteText: { flex: 1, fontSize: 14, fontWeight: '600', lineHeight: 19 },
});
