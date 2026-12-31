import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { LoadingState } from '@/components/ui/LoadingState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LifeTeamGrid } from '@/components/circle/LifeTeamGrid';
import { TextField } from '@/components/ui/TextField';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useCircleData } from '@/hooks/useCircleData';
import { colors, spacing, typography } from '@/constants/theme';

export default function LifeTeamScreen() {
  const { user } = useAuth();
  const data = useCircleData();
  const router = useRouter();
  const [customRole, setCustomRole] = useState('');
  const [adding, setAdding] = useState(false);
  useEffect(() => {
    if (!user) return;
    api.ensureLifeTeam(user.id).catch(() => undefined);
  }, [user]);
  if (!user) return null;
  if (data.loading) return <LoadingState />;
  if (data.error) return <ErrorState message={data.error} onRetry={data.refresh} />;
  const slots = data.lifeTeamSlots.filter((slot) => slot.owner_id === user.id);
  const filled = slots.filter((slot) => data.lifeTeamPicks.some((pick) => pick.slot_id === slot.id && pick.rank === 1)).length;
  return (
    <Screen scroll onRefresh={data.refresh}>
      <Text style={styles.title}>My Life Team</Text>
      <Text style={styles.sub}>Your #1 for every part of life. Earned, never bought.</Text>
      <Text style={styles.count}>{filled} of {slots.length} filled</Text>
      <LifeTeamGrid slots={slots} picks={data.lifeTeamPicks} professionals={data.allProfessionals} onOpen={(slotId) => router.push(`/life-team/${slotId}`)} onAdd={() => setAdding(true)} />
      {adding ? (
        <View style={styles.add}>
          <TextField label="Custom profession" value={customRole} onChangeText={setCustomRole} placeholder="Gardener" />
          <Button title="Add slot" onPress={async () => {
            try {
              await api.addLifeTeamSlot(user.id, customRole);
              setCustomRole('');
              setAdding(false);
              await data.refresh();
            } catch (error) {
              Alert.alert('Could not add', error instanceof Error ? error.message : 'Try again');
            }
          }} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.h1, color: colors.text.primary },
  sub: { ...typography.body, color: colors.text.secondary, marginTop: spacing.xs },
  count: { ...typography.label, color: colors.brand.purple, marginTop: spacing.sm, marginBottom: spacing.md },
  add: { marginTop: spacing.md },
});
