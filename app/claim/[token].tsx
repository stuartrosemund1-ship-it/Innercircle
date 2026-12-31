import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { clearPendingNomination, setPendingNomination } from '@/lib/pendingNomination';
import { colors, spacing, typography } from '@/constants/theme';

export default function ClaimNominationScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const invite = typeof token === 'string' ? token : '';
  const { user } = useAuth();
  const router = useRouter();
  const [preview, setPreview] = useState<{ name: string; category: string; town: string | null; status: string; nominator: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (invite && !user) setPendingNomination(invite);

  useEffect(() => {
    if (!invite) return;
    api.previewNomination(invite).then(setPreview).catch((err) => setError(err instanceof Error ? err.message : 'This invite could not be opened.'));
  }, [invite]);

  if (!invite) return <Screen><Text style={styles.body}>This invite link is missing a token.</Text></Screen>;
  return (
    <Screen scroll>
      <Text style={styles.title}>You have been nominated</Text>
      <Text style={styles.body}>
        {preview ? `${preview.nominator} nominated ${preview.name}${preview.town ? ` in ${preview.town}` : ''}. ` : ''}
        Sign in or create an account to claim this profile. You will then complete the same application as anyone else.
      </Text>
      {error ? <Text style={styles.body}>{error}</Text> : null}
      {!user ? (
        <>
          <Button title="Sign in" onPress={() => router.push('/(auth)/sign-in')} />
          <Button title="Create account" variant="secondary" onPress={() => router.push('/(auth)/sign-up')} style={styles.gap} />
        </>
      ) : (
        <Button title="Claim this profile" onPress={async () => {
          try {
            await api.claimNomination(invite, user.id);
            clearPendingNomination();
            router.replace('/add-professional');
          } catch (err) {
            Alert.alert('Could not claim', err instanceof Error ? err.message : 'Try again');
          }
        }} />
      )}
      <Button title="Decline" variant="ghost" style={styles.gap} onPress={async () => {
        try {
          await api.declineNomination(invite);
          clearPendingNomination();
          Alert.alert('Declined', 'Your contact details have been removed.');
          router.replace(user ? '/(tabs)' : '/(auth)/welcome');
        } catch (err) {
          Alert.alert('Could not decline', err instanceof Error ? err.message : 'Try again');
        }
      }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.h2, color: colors.text.primary, marginBottom: spacing.sm },
  body: { ...typography.body, color: colors.text.secondary, marginBottom: spacing.lg },
  gap: { marginTop: spacing.sm },
});
