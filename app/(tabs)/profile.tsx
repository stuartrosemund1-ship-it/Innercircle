import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { applicationStatusLabel } from '@/lib/application';
import { isDemoMode } from '@/lib/config';
import type { Professional } from '@/types';
import { colors, radii, spacing, typography } from '@/constants/theme';

export default function ProfileScreen() {
  const { user, signOut, refresh } = useAuth();
  const router = useRouter();
  const [applications, setApplications] = useState<Professional[]>([]);
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const load = () => {
      api.getState().then((state) => {
        if (cancelled) return;
        setApplications(state.professionals.filter((professional) => professional.created_by === user.id || professional.owner_user_id === user.id));
      });
    };
    load();
    const unsubscribe = api.subscribe(load);
    return () => { cancelled = true; unsubscribe(); };
  }, [user]);
  if (!user) return null;
  return (
    <Screen scroll>
      <View style={styles.header}>
        <Avatar name={user.full_name} uri={user.avatar_url} size={88} />
        <Text style={styles.name}>{user.full_name}</Text>
        <Text style={styles.meta}>{user.email}</Text>
        {user.city ? <Text style={styles.meta}>{user.city}</Text> : null}
      </View>
      <Button title="Edit profile" onPress={() => router.push('/edit-profile')} />
      <Button title="Privacy controls" variant="secondary" onPress={() => router.push('/privacy')} style={styles.gap} />
      <Button title="Notification preferences" variant="secondary" onPress={() => router.push('/notification-settings')} style={styles.gap} />
      <Button title="Privacy Policy" variant="ghost" onPress={() => router.push('/legal/privacy-policy')} style={styles.gap} />
      <Button title="Terms of Use" variant="ghost" onPress={() => router.push('/legal/terms')} style={styles.gap} />
      {user.is_admin ? <Button title="Admin dashboard" onPress={() => router.push('/admin')} style={styles.gap} /> : null}
      <Button title="Invite a friend" variant="teal" onPress={() => router.push('/invite')} style={styles.gap} />
      <Button title="Apply as a professional" onPress={() => router.push('/add-professional')} style={styles.gap} />
      <Button title="My nominations" variant="secondary" onPress={() => router.push('/nominations')} style={styles.gap} />
      {applications.length > 0 ? (
        <View style={styles.applications}>
          <Text style={styles.section}>Your applications</Text>
          {applications.map((professional) => (
            <Pressable key={professional.id} style={styles.application} onPress={() => router.push(`/professional/${professional.id}`)}>
              <Text style={styles.applicationName}>{professional.name}</Text>
              <Text style={styles.meta}>{applicationStatusLabel(professional.application_status)}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {isDemoMode ? (
        <View style={styles.demoBox}>
          <Text style={styles.demoTitle}>Development tools</Text>
          <Text style={styles.demoBody}>Load labelled sample relationships for demos. Never runs against production Supabase.</Text>
          <Button title="Load development sample network" variant="secondary" onPress={async () => {
            await api.loadSampleNetwork(user.id);
            await refresh();
            Alert.alert('Sample network loaded', 'Sarah and James are now in your local demo circle. Turn on admin view to review Priya Nair and the open report.');
          }} style={styles.gap} />
          <Button title="Load full sample network (busy circle)" variant="secondary" onPress={async () => {
            await api.loadBusySampleNetwork(user.id);
            await refresh();
            Alert.alert('Busy circle loaded', '25 people, a full Life Team, and a busy set of recommendations are now on this device.');
          }} style={styles.gap} />
          <Button title={user.is_admin ? 'Turn off admin view' : 'Turn on admin view'} variant="secondary" onPress={async () => {
            await api.setDemoAdmin(user.id, !user.is_admin);
            await refresh();
          }} style={styles.gap} />
          <Button title="Reset local demo data" variant="danger" onPress={() => {
            Alert.alert('Reset demo data?', 'This clears local development data on this device.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Reset', style: 'destructive', onPress: async () => { await api.resetDemo(); await signOut(); } },
            ]);
          }} style={styles.gap} />
        </View>
      ) : null}
      <Button title="Delete account" variant="danger" onPress={() => {
        Alert.alert('Delete your account?', 'This removes your profile, connections, and professional applications from this device. It cannot be undone.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete account', style: 'destructive', onPress: async () => {
            try { await api.deleteAccount(user.id); await signOut(); }
            catch (error) { Alert.alert('Could not delete', error instanceof Error ? error.message : 'Try again'); }
          } },
        ]);
      }} style={styles.gap} />
      <Button title="Sign out" variant="ghost" onPress={() => signOut()} style={styles.gap} />
    </Screen>
  );
}
const styles = StyleSheet.create({
  header: { alignItems: 'center', marginBottom: spacing.lg, gap: 6 },
  name: { ...typography.h2, color: colors.text.primary },
  meta: { ...typography.caption, color: colors.text.secondary },
  gap: { marginTop: spacing.sm },
  applications: { marginTop: spacing.lg, gap: spacing.sm },
  section: { ...typography.h3, color: colors.text.primary },
  application: { backgroundColor: colors.surface.card, borderRadius: radii.md, borderWidth: 1, borderColor: colors.surface.border, padding: spacing.md },
  applicationName: { ...typography.bodyMedium, color: colors.text.primary },
  demoBox: { marginTop: spacing.lg, padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.demo.banner, gap: spacing.xs },
  demoTitle: { ...typography.h3, color: colors.demo.bannerText },
  demoBody: { ...typography.caption, color: colors.demo.bannerText, marginBottom: spacing.sm },
});
