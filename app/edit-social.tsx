import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { SOCIAL_PLATFORMS, socialLabel, type SocialPlatform } from '@/lib/socialLinks';
import { colors, spacing, typography } from '@/constants/theme';

const EMPTY: Record<SocialPlatform, string> = { instagram: '', facebook: '', tiktok: '', linkedin: '', youtube: '', x: '', website: '' };

export default function EditSocialScreen() {
  const { professionalId } = useLocalSearchParams<{ professionalId: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const [fields, setFields] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!professionalId) return;
    api.getState().then((state) => {
      const professional = state.professionals.find((item) => item.id === professionalId);
      if (!professional) return;
      setFields({ ...EMPTY, ...professional.social_links });
    });
  }, [professionalId]);
  if (!user || !professionalId) return null;
  return (
    <Screen scroll>
      <Text style={styles.title}>Social links</Text>
      <Text style={styles.sub}>Optional. A handle or a full address is fine. These do not change your Life Team place.</Text>
      {SOCIAL_PLATFORMS.map((platform) => (
        <TextField key={platform} label={socialLabel(platform)} value={fields[platform]} onChangeText={(value) => setFields((current) => ({ ...current, [platform]: value }))} autoCapitalize="none" autoCorrect={false} placeholder={platform === 'website' ? 'https://your-site.co.uk' : '@yourname'} />
      ))}
      <Button title="Save links" loading={saving} onPress={async () => {
        setSaving(true);
        try {
          await api.updateSocialLinks(user.id, professionalId, fields);
          router.back();
        } catch (error) {
          Alert.alert('Check the links', error instanceof Error ? error.message : 'Try again');
        } finally { setSaving(false); }
      }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.h2, color: colors.text.primary },
  sub: { ...typography.body, color: colors.text.secondary, marginVertical: spacing.md },
});
