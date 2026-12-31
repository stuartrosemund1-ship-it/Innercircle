import { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { nominationStatusLabel } from '@/lib/nominations';
import type { Nomination } from '@/types';
import { colors, radii, spacing, typography } from '@/constants/theme';

export default function NominationsScreen() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Nomination[]>([]);
  const load = useCallback(() => {
    if (!user) return;
    api.listNominations(user.id).then((items) => setRows(items.filter((item) => item.nominator_id === user.id)));
  }, [user]);
  useEffect(() => { load(); return api.subscribe(load); }, [load]);
  if (!user) return null;
  return (
    <Screen scroll>
      <Text style={styles.title}>My nominations</Text>
      <Text style={styles.body}>Invites expire after 14 days. Contact details are removed once an invite is claimed, declined, cancelled, or expired.</Text>
      {rows.length === 0 ? <EmptyState title="No nominations yet" description="Nominate a professional from Discover, the Pros tab, or an empty Life Team slot." /> : rows.map((item) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.meta}>{item.category}{item.town ? ` · ${item.town}` : ''}</Text>
          <Text style={styles.status}>{nominationStatusLabel(item.status)}</Text>
          {item.email || item.phone ? <Text style={styles.meta}>{[item.phone, item.email].filter(Boolean).join(' · ')}</Text> : null}
          <Text style={styles.meta}>{item.trust_note}</Text>
          {item.status === 'invited' || item.status === 'claimed' || item.status === 'applied' ? (
            <Button title="Cancel nomination" variant="danger" onPress={() => {
              Alert.alert('Cancel this nomination?', 'The invite will stop working and their contact details will be removed.', [
                { text: 'Keep', style: 'cancel' },
                { text: 'Cancel nomination', style: 'destructive', onPress: async () => {
                  try { await api.cancelNomination(user.id, item.id); load(); }
                  catch (error) { Alert.alert('Could not cancel', error instanceof Error ? error.message : 'Try again'); }
                } },
              ]);
            }} />
          ) : null}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.h2, color: colors.text.primary },
  body: { ...typography.body, color: colors.text.secondary, marginVertical: spacing.md },
  card: { backgroundColor: colors.surface.card, borderRadius: radii.md, borderWidth: 1, borderColor: colors.surface.border, padding: spacing.md, marginBottom: spacing.sm, gap: spacing.xs },
  name: { ...typography.bodyMedium, color: colors.text.primary },
  meta: { ...typography.caption, color: colors.text.secondary },
  status: { ...typography.label, color: colors.brand.purple },
});
