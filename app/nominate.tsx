import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { isDemoMode } from '@/lib/config';
import { nominationIssues } from '@/lib/nominations';
import { PROFESSIONAL_CATEGORIES, type LifeTeamSlot, type NominationInput, type ProfessionalCategory } from '@/types';
import { colors, radii, spacing, typography } from '@/constants/theme';

function inviteUrl(token: string) {
  if (typeof window !== 'undefined' && window.location?.origin) return `${window.location.origin}/Innercircle/claim/${token}`;
  return Linking.createURL(`claim/${token}`);
}

export default function NominateScreen() {
  const { slotId } = useLocalSearchParams<{ slotId?: string }>();
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [slots, setSlots] = useState<LifeTeamSlot[]>([]);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProfessionalCategory>('Electricians and Plumbers');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [business, setBusiness] = useState('');
  const [town, setTown] = useState('');
  const [slot, setSlot] = useState<string | null>(typeof slotId === 'string' ? slotId : null);
  const [note, setNote] = useState('');
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState<{ token: string; name: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    api.getState().then((state) => {
      const mine = state.lifeTeamSlots.filter((item) => item.owner_id === user.id);
      setSlots(mine);
      const chosen = mine.find((item) => item.id === slotId);
      if (chosen) {
        setSlot(chosen.id);
        if (chosen.profession === 'Electrician' || chosen.profession === 'Plumber') setCategory('Electricians and Plumbers');
      }
    });
  }, [user, slotId]);

  if (!user) return null;

  function input(): NominationInput {
    return { name, category, email, phone, business_name: business, town, slot_id: slot, trust_note: note, consent };
  }

  if (sent) {
    const url = inviteUrl(sent.token);
    return (
      <Screen scroll>
        <Text style={styles.title}>Invite ready</Text>
        <Text style={styles.body}>{sent.name} is not on Inner Circle yet. Send them this link. Nothing is emailed or texted from the app.</Text>
        <Text style={styles.link}>{url}</Text>
        <Button title="Copy link" onPress={async () => { await Clipboard.setStringAsync(url); Alert.alert('Copied', 'The invite link is on the clipboard.'); }} />
        <Button title="Share link" variant="secondary" onPress={() => Share.share({ message: url })} style={styles.gap} />
        {isDemoMode ? (
          <Button title="Simulate pro opening the invite" variant="teal" style={styles.gap} onPress={async () => {
            await signOut();
            router.replace(`/claim/${sent.token}`);
          }} />
        ) : null}
        <Button title="Done" variant="ghost" onPress={() => router.replace('/nominations')} style={styles.gap} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <Text style={styles.title}>Nominate a professional</Text>
      <Text style={styles.body}>Bring someone you already trust onto Inner Circle. They still go through the same checks as anyone else.</Text>
      <TextField label="Name" value={name} onChangeText={setName} />
      <Text style={styles.label}>Trade</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips}>
        {PROFESSIONAL_CATEGORIES.map((item) => (
          <Pressable key={item} onPress={() => setCategory(item)} style={[styles.chip, category === item && styles.chipActive]}>
            <Text style={styles.chipText}>{item}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <TextField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="07700 900123" />
      <TextField label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Text style={styles.hint}>Add a phone number, an email, or both.</Text>
      <TextField label="Business name (optional)" value={business} onChangeText={setBusiness} />
      <TextField label="Town (optional)" value={town} onChangeText={setTown} />
      <Text style={styles.label}>Life Team slot (optional)</Text>
      <View style={styles.wrap}>
        <Pressable onPress={() => setSlot(null)} style={[styles.chip, !slot && styles.chipActive]}><Text style={styles.chipText}>None</Text></Pressable>
        {slots.map((item) => (
          <Pressable key={item.id} onPress={() => setSlot(item.id)} style={[styles.chip, slot === item.id && styles.chipActive]}>
            <Text style={styles.chipText}>{item.profession}</Text>
          </Pressable>
        ))}
      </View>
      <TextField label="Why do you trust them?" value={note} onChangeText={setNote} multiline />
      <Pressable onPress={() => setConsent((value) => !value)} style={[styles.consent, consent && styles.consentOn]}>
        <Text style={styles.consentText}>{consent ? '✓ ' : ''}I know this person and they are happy to be contacted</Text>
      </Pressable>
      <Button title="Create invite" loading={loading} onPress={async () => {
        const issues = nominationIssues(input());
        if (issues.length) { Alert.alert('Check the form', issues[0]); return; }
        setLoading(true);
        try {
          const result = await api.createNomination(user.id, input());
          setSent({ token: result.token, name: name.trim() });
        } catch (error) {
          Alert.alert('Could not nominate', error instanceof Error ? error.message : 'Try again');
        } finally { setLoading(false); }
      }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.h2, color: colors.text.primary, marginBottom: spacing.sm },
  body: { ...typography.body, color: colors.text.secondary, marginBottom: spacing.md },
  label: { ...typography.label, color: colors.text.secondary, marginBottom: spacing.xs },
  hint: { ...typography.caption, color: colors.text.muted, marginBottom: spacing.md },
  chips: { marginBottom: spacing.md, maxHeight: 44 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radii.full, backgroundColor: colors.surface.muted, marginRight: 8 },
  chipActive: { backgroundColor: colors.brand.purpleSoft },
  chipText: { ...typography.caption, color: colors.text.secondary },
  consent: { borderWidth: 1, borderColor: colors.surface.border, borderRadius: radii.md, padding: spacing.md, marginBottom: spacing.md, backgroundColor: colors.surface.card },
  consentOn: { borderColor: colors.brand.purple, backgroundColor: colors.brand.purpleSoft },
  consentText: { ...typography.body, color: colors.text.primary },
  link: { ...typography.caption, color: colors.text.primary, backgroundColor: colors.surface.card, padding: spacing.md, borderRadius: radii.md, marginBottom: spacing.md },
  gap: { marginTop: spacing.sm },
});
