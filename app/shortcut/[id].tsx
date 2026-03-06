import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Share,
  Platform,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons, Feather } from "@expo/vector-icons";
import Animated, {
  FadeIn,
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import Colors from "@/constants/colors";
import { type GeneratedShortcut, type ShortcutStep } from "@/contexts/ShortcutContext";

const C = Colors.dark;

const STEP_COLORS: Record<string, string> = {
  input: C.accent,
  web: "#FF6B6B",
  media: "#FFB830",
  process: "#7B61FF",
  condition: "#00E5A0",
  output: "#FF9F43",
  system: "#A0A0B8",
};

const STEP_ICONS: Record<string, string> = {
  input: "arrow-down-circle",
  web: "globe",
  media: "image",
  process: "cpu",
  condition: "git-branch",
  output: "arrow-up-circle",
  system: "settings",
};

function DetailStep({
  step,
  index,
  total,
}: {
  step: ShortcutStep;
  index: number;
  total: number;
}) {
  const color = STEP_COLORS[step.type] ?? C.textSecondary;
  const icon = STEP_ICONS[step.type] ?? "circle";
  const isLast = index === total - 1;

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 60).springify()}
      style={styles.detailStep}
    >
      <View style={styles.stepLeft}>
        {!isLast && (
          <View style={[styles.connector, { backgroundColor: color + "30" }]} />
        )}
        <View
          style={[
            styles.stepIcon,
            { borderColor: color + "60", backgroundColor: color + "15" },
          ]}
        >
          <Feather name={icon as any} size={16} color={color} />
        </View>
        <Text style={[styles.stepIndex, { color }]}>{step.index}</Text>
      </View>
      <View style={styles.stepBody}>
        <View
          style={[
            styles.stepTypeBadge,
            { backgroundColor: color + "20", borderColor: color + "40" },
          ]}
        >
          <Text style={[styles.stepTypeText, { color }]}>
            {step.type.toUpperCase()}
          </Text>
        </View>
        <Text style={styles.detailStepAction}>{step.action}</Text>
        <Text style={styles.detailStepDetail}>{step.detail}</Text>
      </View>
    </Animated.View>
  );
}

function InstallSection({ shortcut }: { shortcut: GeneratedShortcut }) {
  const [copied, setCopied] = useState(false);
  const scale = useSharedValue(1);
  const btnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handleCopy = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    scale.value = withSpring(0.95, {}, () => {
      scale.value = withSpring(1);
    });
    const code = shortcut.scriptableCode ?? buildFallbackScript(shortcut);
    await Clipboard.setStringAsync(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleOpenScriptable = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const canOpen = await Linking.canOpenURL("scriptable:///");
    if (canOpen) {
      await Linking.openURL("scriptable:///");
    } else {
      await Linking.openURL(
        "https://apps.apple.com/app/scriptable/id1405459188"
      );
    }
  };

  const handleOpenShortcuts = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await Linking.openURL("shortcuts://");
  };

  const code = shortcut.scriptableCode ?? buildFallbackScript(shortcut);

  return (
    <Animated.View entering={FadeInDown.delay(320)} style={styles.installSection}>
      <View style={styles.installHeader}>
        <View style={styles.installTitleRow}>
          <View style={styles.installIconWrap}>
            <Ionicons name="download" size={18} color={C.accent} />
          </View>
          <View>
            <Text style={styles.installTitle}>Install on iPhone</Text>
            <Text style={styles.installSub}>
              Run this automation via Scriptable
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.stepsGuide}>
        {[
          { n: "1", text: "Copy the script below" },
          { n: "2", text: "Open Scriptable app (free on App Store)" },
          { n: "3", text: 'Tap  +  and paste the script' },
          { n: "4", text: "Tap Run to execute your automation" },
        ].map(({ n, text }) => (
          <View key={n} style={styles.guideRow}>
            <View style={styles.guideNum}>
              <Text style={styles.guideNumText}>{n}</Text>
            </View>
            <Text style={styles.guideText}>{text}</Text>
          </View>
        ))}
      </View>

      <View style={styles.codePreview}>
        <View style={styles.codeHeader}>
          <View style={styles.codeDots}>
            {["#FF5F57", "#FFBD2E", "#28C840"].map((c) => (
              <View key={c} style={[styles.codeDot, { backgroundColor: c }]} />
            ))}
          </View>
          <Text style={styles.codeLabel}>scriptable_script.js</Text>
        </View>
        <ScrollView
          style={styles.codeScroll}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >
          <Text style={styles.codeText}>{code.slice(0, 600)}</Text>
          {code.length > 600 && (
            <Text style={styles.codeMore}>
              ... +{code.length - 600} more characters
            </Text>
          )}
        </ScrollView>
      </View>

      <View style={styles.installBtns}>
        <Animated.View style={[{ flex: 1 }, btnStyle]}>
          <Pressable
            onPress={handleCopy}
            style={[styles.primaryBtn, copied && styles.primaryBtnSuccess]}
          >
            <Ionicons
              name={copied ? "checkmark-circle" : "copy"}
              size={16}
              color="#0A0A0B"
            />
            <Text style={styles.primaryBtnText}>
              {copied ? "Copied!" : "Copy Script"}
            </Text>
          </Pressable>
        </Animated.View>

        <Pressable onPress={handleOpenScriptable} style={styles.secondaryBtn}>
          <Ionicons name="open-outline" size={16} color={C.accent} />
          <Text style={styles.secondaryBtnText}>Open Scriptable</Text>
        </Pressable>
      </View>

      <View style={styles.dividerRow}>
        <View style={styles.divLine} />
        <Text style={styles.divText}>or use native Shortcuts app</Text>
        <View style={styles.divLine} />
      </View>

      <Pressable
        onPress={handleOpenShortcuts}
        style={({ pressed }) => [
          styles.shortcutsBtn,
          pressed && { opacity: 0.7 },
        ]}
      >
        <Ionicons name="apps-outline" size={16} color="#B060FF" />
        <Text style={styles.shortcutsBtnText}>Open Apple Shortcuts</Text>
        <Feather name="chevron-right" size={14} color="#B060FF" />
      </Pressable>
    </Animated.View>
  );
}

function buildFallbackScript(shortcut: GeneratedShortcut): string {
  const steps = shortcut.steps
    .map((s) => `// Step ${s.index}: ${s.action}\n// ${s.detail}`)
    .join("\n\n");
  return `// ${shortcut.name}
// ${shortcut.description}
// Generated by Shortcut AI

${steps}

// TODO: Implement the above steps using Scriptable APIs
// Docs: https://docs.scriptable.app

const alert = new Alert();
alert.title = "${shortcut.name}";
alert.message = "Script template generated. Please implement the steps above.";
alert.addAction("OK");
await alert.present();
Script.complete();`;
}

export default function ShortcutDetailScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string; data: string }>();

  const shortcut = useMemo<GeneratedShortcut | null>(() => {
    try {
      return params.data ? JSON.parse(decodeURIComponent(params.data as string)) : null;
    } catch {
      try {
        return params.data ? JSON.parse(params.data as string) : null;
      } catch {
        return null;
      }
    }
  }, [params.data]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  if (!shortcut) {
    return (
      <View style={[styles.root, { alignItems: "center", justifyContent: "center" }]}>
        <Text style={{ color: C.textSecondary }}>Shortcut not found</Text>
      </View>
    );
  }

  const handleShare = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const stepsText = shortcut.steps
      .map((s) => `${s.index}. ${s.action}: ${s.detail}`)
      .join("\n");
    const text = `${shortcut.name}\n\n${shortcut.description}\n\nSteps:\n${stepsText}\n\nGenerated by Shortcut AI`;
    await Share.share({ message: text, title: shortcut.name });
  };

  return (
    <View style={[styles.root, { backgroundColor: C.background }]}>
      <Animated.View
        entering={FadeIn}
        style={[styles.navBar, { paddingTop: topPad + 4 }]}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="close" size={20} color={C.text} />
        </Pressable>
        <Text style={styles.navTitle} numberOfLines={1}>
          {shortcut.name}
        </Text>
        <Pressable onPress={handleShare} style={styles.shareBtn}>
          <Feather name="share" size={18} color={C.accent} />
        </Pressable>
      </Animated.View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: bottomPad + 24,
          paddingTop: 16,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.delay(50)} style={styles.heroCard}>
          <View style={styles.heroMeta}>
            <View
              style={[
                styles.heroBadge,
                {
                  backgroundColor: C.accentGlow,
                  borderColor: C.accent + "40",
                },
              ]}
            >
              <Text style={[styles.heroBadgeText, { color: C.accent }]}>
                {shortcut.category}
              </Text>
            </View>
            <View style={styles.heroBadge}>
              <Ionicons name="time-outline" size={11} color={C.textSecondary} />
              <Text style={styles.heroBadgeText}>
                {shortcut.estimatedTime} to build
              </Text>
            </View>
            <View style={styles.heroBadge}>
              <Ionicons
                name="bar-chart-outline"
                size={11}
                color={C.textSecondary}
              />
              <Text style={styles.heroBadgeText}>{shortcut.difficulty}</Text>
            </View>
          </View>
          <Text style={styles.heroName}>{shortcut.name}</Text>
          <Text style={styles.heroDesc}>{shortcut.description}</Text>

          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{shortcut.steps.length}</Text>
              <Text style={styles.statLabel}>Actions</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>{shortcut.tips.length}</Text>
              <Text style={styles.statLabel}>Tips</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>
                {shortcut.requiredApps.length}
              </Text>
              <Text style={styles.statLabel}>Apps</Text>
            </View>
          </View>
        </Animated.View>

        <View style={styles.promptBox}>
          <Text style={styles.promptLabel}>ORIGINAL PROMPT</Text>
          <Text style={styles.promptText}>"{shortcut.prompt}"</Text>
        </View>

        <InstallSection shortcut={shortcut} />

        <Animated.View entering={FadeInDown.delay(100)} style={styles.section}>
          <Text style={styles.sectionTitle}>Step-by-Step Actions</Text>
          <Text style={styles.sectionSub}>Build this in Apple Shortcuts</Text>
        </Animated.View>

        {shortcut.steps.map((step, i) => (
          <DetailStep
            key={step.index}
            step={step}
            index={i}
            total={shortcut.steps.length}
          />
        ))}

        {shortcut.requiredApps.length > 0 && (
          <Animated.View
            entering={FadeInDown.delay(200)}
            style={styles.block}
          >
            <Text style={styles.blockTitle}>Required Apps</Text>
            <View style={styles.appsGrid}>
              {shortcut.requiredApps.map((app, i) => (
                <View key={i} style={styles.appCard}>
                  <Ionicons name="apps-outline" size={18} color={C.accent} />
                  <Text style={styles.appCardText}>{app}</Text>
                </View>
              ))}
            </View>
          </Animated.View>
        )}

        {shortcut.tips.length > 0 && (
          <Animated.View
            entering={FadeInDown.delay(250)}
            style={styles.block}
          >
            <Text style={styles.blockTitle}>Tips & Notes</Text>
            {shortcut.tips.map((tip, i) => (
              <View key={i} style={styles.tipItem}>
                <View style={styles.tipBullet}>
                  <Ionicons
                    name="information-circle"
                    size={16}
                    color={C.accentDim}
                  />
                </View>
                <Text style={styles.tipItemText}>{tip}</Text>
              </View>
            ))}
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.background },
  navBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.surfaceBorder,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.surfaceBorder,
  },
  navTitle: {
    flex: 1,
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: C.text,
  },
  shareBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: C.accentGlow,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.accent + "30",
  },
  heroCard: {
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
    padding: 18,
    marginBottom: 12,
  },
  heroMeta: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
    marginBottom: 12,
  },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    backgroundColor: C.surfaceElevated,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
  },
  heroBadgeText: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    color: C.textSecondary,
  },
  heroName: {
    fontFamily: "Inter_700Bold",
    fontSize: 24,
    color: C.text,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  heroDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: C.textSecondary,
    lineHeight: 21,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: "row",
    backgroundColor: C.surfaceElevated,
    borderRadius: 10,
    padding: 14,
    justifyContent: "space-around",
    borderWidth: 1,
    borderColor: C.surfaceBorder,
  },
  stat: { alignItems: "center", gap: 2 },
  statValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    color: C.accent,
  },
  statLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: C.textSecondary,
  },
  statDivider: {
    width: 1,
    backgroundColor: C.surfaceBorder,
    alignSelf: "stretch",
  },
  promptBox: {
    backgroundColor: C.surfaceElevated,
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
    borderLeftWidth: 3,
    borderLeftColor: C.accent,
    marginBottom: 16,
  },
  promptLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 10,
    color: C.textMuted,
    letterSpacing: 1,
    marginBottom: 6,
  },
  promptText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: C.textSecondary,
    fontStyle: "italic",
    lineHeight: 19,
  },
  installSection: {
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.accent + "30",
    marginBottom: 20,
    overflow: "hidden",
  },
  installHeader: {
    padding: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.surfaceBorder,
    backgroundColor: C.accentGlow,
  },
  installTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  installIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: C.accent + "25",
    borderWidth: 1,
    borderColor: C.accent + "50",
    alignItems: "center",
    justifyContent: "center",
  },
  installTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    color: C.text,
  },
  installSub: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: C.textSecondary,
    marginTop: 1,
  },
  stepsGuide: {
    padding: 16,
    gap: 10,
  },
  guideRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  guideNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: C.surfaceElevated,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  guideNumText: {
    fontFamily: "Inter_700Bold",
    fontSize: 11,
    color: C.accent,
  },
  guideText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: C.textSecondary,
    flex: 1,
  },
  codePreview: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: "#0D0D10",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2A2A35",
    overflow: "hidden",
  },
  codeHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "#141418",
    borderBottomWidth: 1,
    borderBottomColor: "#2A2A35",
    gap: 10,
  },
  codeDots: {
    flexDirection: "row",
    gap: 5,
  },
  codeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  codeLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: "#666680",
  },
  codeScroll: {
    maxHeight: 140,
    padding: 12,
  },
  codeText: {
    fontFamily: Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" }),
    fontSize: 11,
    color: "#A8B4CC",
    lineHeight: 17,
  },
  codeMore: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: "#666680",
    marginTop: 4,
    fontStyle: "italic",
  },
  installBtns: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.accent,
    padding: 13,
    borderRadius: 10,
    gap: 7,
  },
  primaryBtnSuccess: {
    backgroundColor: C.success,
  },
  primaryBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: "#0A0A0B",
  },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.accentGlow,
    borderWidth: 1,
    borderColor: C.accent + "40",
    padding: 13,
    borderRadius: 10,
    gap: 7,
    paddingHorizontal: 16,
  },
  secondaryBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: C.accent,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 10,
    marginBottom: 14,
  },
  divLine: {
    flex: 1,
    height: 1,
    backgroundColor: C.surfaceBorder,
  },
  divText: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: C.textMuted,
  },
  shortcutsBtn: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: "rgba(176,96,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(176,96,255,0.3)",
    borderRadius: 10,
    padding: 13,
    gap: 10,
  },
  shortcutsBtnText: {
    flex: 1,
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: "#B060FF",
  },
  section: { marginBottom: 16 },
  sectionTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 18,
    color: C.text,
    marginBottom: 2,
  },
  sectionSub: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: C.textMuted,
  },
  detailStep: {
    flexDirection: "row",
    gap: 14,
    marginBottom: 16,
  },
  stepLeft: {
    width: 44,
    alignItems: "center",
    position: "relative",
  },
  connector: {
    position: "absolute",
    top: 44,
    bottom: -16,
    width: 2,
    borderRadius: 1,
    left: 21,
  },
  stepIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    marginBottom: 4,
  },
  stepIndex: {
    fontFamily: "Inter_700Bold",
    fontSize: 10,
  },
  stepBody: { flex: 1, paddingTop: 4 },
  stepTypeBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    marginBottom: 6,
  },
  stepTypeText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 9,
    letterSpacing: 0.8,
  },
  detailStepAction: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: C.text,
    marginBottom: 4,
    lineHeight: 20,
  },
  detailStepDetail: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: C.textSecondary,
    lineHeight: 19,
  },
  block: {
    backgroundColor: C.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
    padding: 16,
    marginBottom: 12,
    marginTop: 4,
  },
  blockTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: C.text,
    marginBottom: 12,
  },
  appsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  appCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: C.surfaceElevated,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
  },
  appCardText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: C.text,
  },
  tipItem: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
    alignItems: "flex-start",
  },
  tipBullet: { marginTop: 1 },
  tipItemText: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: C.textSecondary,
    lineHeight: 19,
  },
});
