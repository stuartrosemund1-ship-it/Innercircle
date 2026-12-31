import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { colors, typography } from '@/constants/theme';
import { Avatar } from '@/components/ui/Avatar';
import { VerifiedBadge } from '@/components/ui/VerifiedBadge';
import { layoutCircle } from '@/components/circle/circleLayout';
import type { Profile, Professional } from '@/types';

function shortName(name: string) {
  const parts = name.split(' ').filter(Boolean);
  if ((parts[0] === 'Dr' || parts[0] === 'Dr.') && parts[1]) return parts[1];
  return parts[0] ?? name;
}

export function CircleGraph({ me, people, professionals, mode, onSelectPerson, onSelectProfessional, onShowMore }: {
  me: Profile; people: Profile[]; professionals: Professional[]; mode: 'people' | 'professionals' | 'shared';
  onSelectPerson: (id: string) => void; onSelectProfessional: (id: string) => void; onShowMore?: () => void;
}) {
  const nodes = mode === 'people'
    ? people.map((p) => ({ id: p.id, name: p.full_name, kind: 'person' as const, uri: p.avatar_url, verified: false }))
    : professionals.map((p) => ({ id: p.id, name: p.name, kind: 'professional' as const, uri: p.avatar_url, verified: p.application_status === 'approved' && p.is_verified }));
  const layout = layoutCircle(nodes.length);
  const shown = nodes.slice(0, layout.visible);
  const cx = layout.size / 2;
  const cy = layout.size / 2;
  const half = layout.avatar / 2;
  return (
    <View style={[styles.wrap, { width: layout.size, height: layout.size }]} accessibilityLabel="My Circle visualization">
      <Svg width={layout.size} height={layout.size} style={StyleSheet.absoluteFill}>
        <Circle cx={cx} cy={cy} r={layout.dense ? 124 : 130} stroke={colors.brand.purpleSoft} strokeWidth={2} fill="none" />
        {layout.dense ? <Circle cx={cx} cy={cy} r={68} stroke={colors.brand.purpleSoft} strokeWidth={1.5} fill="none" /> : null}
        {layout.points.map((point, i) => (
          <Line key={`line-${i}`} x1={cx} y1={cy} x2={point.x} y2={point.y} stroke={colors.surface.border} strokeWidth={1.5} />
        ))}
        <Circle cx={cx} cy={cy} r={layout.dense ? 26 : 36} fill={colors.brand.purpleSoft} />
      </Svg>
      <View style={[styles.node, { width: layout.dense ? 64 : 88, left: cx - (layout.dense ? 32 : 28), top: cy - (layout.dense ? 22 : 28) }]}>
        <Avatar name={me.full_name} uri={me.avatar_url} size={layout.dense ? 40 : 56} />
        <Text style={styles.meLabel} numberOfLines={1}>You</Text>
      </View>
      {shown.map((node, i) => {
        const point = layout.points[i];
        const box = layout.dense ? 64 : 88;
        return (
          <Pressable key={node.id} onPress={() => node.kind === 'person' ? onSelectPerson(node.id) : onSelectProfessional(node.id)} style={[styles.node, { width: box, left: point.x - box / 2, top: point.y - half }]} accessibilityRole="button" accessibilityLabel={node.verified ? `${node.name}, verified` : node.name}>
            <Avatar name={node.name} uri={node.uri} size={layout.avatar} />
            <Text style={[styles.nodeLabel, layout.dense && styles.nodeLabelDense]} numberOfLines={1}>{shortName(node.name)}</Text>
            {node.verified && !layout.dense ? <VerifiedBadge /> : null}
          </Pressable>
        );
      })}
      {layout.more && layout.hidden > 0 ? (
        <Pressable onPress={onShowMore} style={[styles.node, styles.more, { left: layout.more.x - 28, top: layout.more.y - 18 }]} accessibilityRole="button" accessibilityLabel={`${layout.hidden} more, show the list`}>
          <Text style={styles.moreText}>+{layout.hidden}</Text>
          <Text style={styles.moreHint}>more</Text>
        </Pressable>
      ) : null}
      {nodes.length === 0 ? (
        <View style={styles.emptyOverlay} pointerEvents="none">
          <Text style={styles.emptyText}>{mode === 'people' ? 'People you connect with will appear here' : 'Professionals you trust will appear here'}</Text>
        </View>
      ) : null}
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: { alignSelf: 'center', marginVertical: 8, maxWidth: '100%' },
  node: { position: 'absolute', alignItems: 'center', gap: 2 },
  meLabel: { ...typography.caption, color: colors.brand.purpleDeep, marginTop: 2, fontFamily: 'PlusJakartaSans_600SemiBold' },
  nodeLabel: { ...typography.caption, color: colors.text.secondary, marginTop: 2, maxWidth: 72, textAlign: 'center' },
  nodeLabelDense: { fontSize: 11, lineHeight: 14, maxWidth: 60, marginTop: 1 },
  more: { width: 56, height: 44, borderRadius: 22, backgroundColor: colors.brand.purpleSoft, justifyContent: 'center' },
  moreText: { ...typography.label, color: colors.brand.purpleDeep },
  moreHint: { ...typography.caption, fontSize: 11, lineHeight: 13, color: colors.brand.purple },
  emptyOverlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 48 },
  emptyText: { ...typography.caption, color: colors.text.muted, textAlign: 'center' },
});
