import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { VerifiedBadge } from '@/components/ui/VerifiedBadge';
import { isVerifiedProfessional } from '@/lib/application';
import { primaryPick } from '@/lib/lifeTeam';
import type { LifeTeamPick, LifeTeamSlot, Professional } from '@/types';
import { colors, radii, spacing, typography } from '@/constants/theme';

export function LifeTeamStrip({ slots, picks, professionals, onOpen, onAdd }: {
  slots: LifeTeamSlot[];
  picks: LifeTeamPick[];
  professionals: Professional[];
  onOpen: (slotId: string) => void;
  onAdd: () => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} nestedScrollEnabled contentContainerStyle={styles.row}>
      {slots.map((slot) => {
        const lead = primaryPick(picks, slot.id);
        const professional = lead ? professionals.find((item) => item.id === lead.professional_id) : undefined;
        return (
          <Pressable key={slot.id} accessibilityRole="button" accessibilityLabel={professional ? `${slot.profession}, ${professional.name}` : `${slot.profession}, open spot`} onPress={() => onOpen(slot.id)} style={styles.card}>
            <Text style={styles.role} numberOfLines={2}>{slot.profession}</Text>
            {professional ? (
              <>
                <Avatar name={professional.name} uri={professional.avatar_url} size={48} />
                <Text style={styles.name} numberOfLines={2}>{professional.name}</Text>
                <Text style={styles.rank}>#1</Text>
                {isVerifiedProfessional(professional) ? <VerifiedBadge /> : null}
              </>
            ) : (
              <>
                <View style={styles.openMark}><Text style={styles.plus}>+</Text></View>
                <Text style={styles.open}>Open spot</Text>
                <Text style={styles.fill}>Fill</Text>
              </>
            )}
          </Pressable>
        );
      })}
      <Pressable accessibilityRole="button" accessibilityLabel="Add profession" onPress={onAdd} style={[styles.card, styles.add]}>
        <View style={styles.openMark}><Text style={styles.plus}>+</Text></View>
        <Text style={styles.addLabel}>Add profession</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingVertical: spacing.xs, paddingRight: spacing.md },
  card: { width: 148, minHeight: 168, backgroundColor: colors.surface.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.surface.border, padding: spacing.md, alignItems: 'center', gap: spacing.xs },
  add: { borderStyle: 'dashed', justifyContent: 'center' },
  role: { ...typography.label, color: colors.text.secondary, textAlign: 'center' },
  name: { ...typography.bodyMedium, color: colors.text.primary, textAlign: 'center' },
  rank: { ...typography.caption, color: colors.brand.teal },
  open: { ...typography.caption, color: colors.text.muted, textAlign: 'center' },
  fill: { ...typography.label, color: colors.brand.purple },
  openMark: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.brand.purpleSoft, alignItems: 'center', justifyContent: 'center' },
  plus: { ...typography.h2, color: colors.brand.purple },
  addLabel: { ...typography.label, color: colors.brand.purple, textAlign: 'center' },
});
