import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import { hasSocialLinks, SOCIAL_PLATFORMS, type SocialLinks, type SocialPlatform } from '@/lib/socialLinks';
import { colors, spacing, typography } from '@/constants/theme';

const ICONS: Record<SocialPlatform, string> = {
  instagram: 'instagram',
  facebook: 'facebook',
  tiktok: 'tiktok',
  linkedin: 'linkedin',
  youtube: 'youtube',
  x: 'twitter',
  website: 'globe',
};

export function SocialLinkRow({ links }: { links: SocialLinks | null | undefined }) {
  if (!hasSocialLinks(links)) return null;
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {SOCIAL_PLATFORMS.map((platform) => {
          const url = links?.[platform];
          if (!url) return null;
          return (
            <Pressable key={platform} accessibilityRole="link" accessibilityLabel={platform === 'x' ? 'X' : platform} onPress={() => Linking.openURL(url)} style={styles.icon}>
              <FontAwesome5 name={ICONS[platform]} size={18} color={colors.brand.purpleDeep} brand={platform !== 'website'} />
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.note}>Bookings, quotes and reviews happen in Inner Circle. Rankings and the number one slot stay earned in the app. Social links do not affect ranking.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm, marginBottom: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm },
  icon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.brand.purpleSoft, alignItems: 'center', justifyContent: 'center' },
  note: { ...typography.caption, color: colors.text.secondary, textAlign: 'center' },
});
