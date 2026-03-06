import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { Ionicons, Feather } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  FadeIn,
  FadeInDown,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import Colors from "@/constants/colors";
import { apiRequest } from "@/lib/query-client";
import { useShortcuts, type GeneratedShortcut } from "@/contexts/ShortcutContext";

const C = Colors.dark;

const SUGGESTIONS = [
  "TikTok video downloader to Photos",
  "Save article to Notion database",
  "Translate selected text to English",
  "Set a focus mode timer for deep work",
  "Batch resize and convert images to JPEG",
  "Auto-reply to texts while driving",
];

const STEP_COLORS: Record<string, string> = {
  input: C.accent,
  web: "#FF6B6B",
  media: "#FFB830",
  process: "#7B61FF",
  condition: "#00E5A0",
  output: "#FF9F43",
  system: "#A0A0B8",
};

function StepTypeIcon({ type }: { type: string }) {
  const color = STEP_COLORS[type] ?? C.textSecondary;
  const icons: Record<string, string> = {
    input: "arrow-down-circle",
    web: "globe",
    media: "image",
    process: "cpu",
    condition: "git-branch",
    output: "arrow-up-circle",
    system: "settings",
  };
  return <Feather name={(icons[type] ?? "circle") as any} size={13} color={color} />;
}

function SuggestionPill({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      onPress={() => {
        scale.value = withSequence(withSpring(0.95), withSpring(1));
        onPress();
      }}
    >
      <Animated.View style={[styles.pill, animStyle]}>
        <Text style={styles.pillText}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

function ShortcutCard({ shortcut, prompt }: { shortcut: GeneratedShortcut; prompt: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopyScript = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const code = shortcut.scriptableCode ?? `// ${shortcut.name}\n// ${shortcut.description}\n\nconst alert = new Alert();\nalert.title = "${shortcut.name}";\nalert.addAction("OK");\nawait alert.present();\nScript.complete();`;
    await Clipboard.setStringAsync(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <Animated.View entering={FadeInDown.springify().damping(18)} style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardMeta}>
          <View style={[styles.badge, { backgroundColor: C.accentGlow, borderColor: C.accent + "40" }]}>
            <Text style={[styles.badgeText, { color: C.accent }]}>{shortcut.category}</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: "#1E1E24" }]}>
            <Ionicons name="time-outline" size={10} color={C.textSecondary} />
            <Text style={styles.badgeText}>{shortcut.estimatedTime}</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: "#1E1E24" }]}>
            <Text style={styles.badgeText}>{shortcut.difficulty}</Text>
          </View>
        </View>
        <Text style={styles.cardName}>{shortcut.name}</Text>
        <Text style={styles.cardDesc}>{shortcut.description}</Text>
      </View>

      <View style={styles.divider} />

      <Text style={styles.sectionLabel}>ACTIONS</Text>
      {shortcut.steps.map((step, i) => (
        <Animated.View
          entering={FadeInDown.delay(i * 40).springify()}
          key={step.index}
          style={styles.stepRow}
        >
          <View style={styles.stepLeft}>
            <View style={[styles.stepLine, i === shortcut.steps.length - 1 && styles.stepLineLast]} />
            <View style={[styles.stepDot, { borderColor: STEP_COLORS[step.type] ?? C.textMuted }]}>
              <StepTypeIcon type={step.type} />
            </View>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepAction}>{step.action}</Text>
            <Text style={styles.stepDetail}>{step.detail}</Text>
          </View>
        </Animated.View>
      ))}

      {shortcut.tips.length > 0 && (
        <>
          <View style={styles.divider} />
          <Text style={styles.sectionLabel}>TIPS</Text>
          {shortcut.tips.map((tip, i) => (
            <View key={i} style={styles.tipRow}>
              <Ionicons name="information-circle" size={14} color={C.accentDim} />
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))}
        </>
      )}

      {shortcut.requiredApps.length > 0 && (
        <>
          <View style={styles.divider} />
          <Text style={styles.sectionLabel}>REQUIRED APPS</Text>
          <View style={styles.appsRow}>
            {shortcut.requiredApps.map((app, i) => (
              <View key={i} style={styles.appChip}>
                <Text style={styles.appChipText}>{app}</Text>
              </View>
            ))}
          </View>
        </>
      )}

      <View style={styles.cardActions}>
        <Pressable
          style={({ pressed }) => [styles.installBtn, copied && styles.installBtnSuccess, pressed && { opacity: 0.8 }]}
          onPress={handleCopyScript}
        >
          <Ionicons name={copied ? "checkmark-circle" : "copy-outline"} size={15} color="#0A0A0B" />
          <Text style={styles.installBtnText}>{copied ? "Copied!" : "Copy Script"}</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.openBtn, pressed && { opacity: 0.7 }]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push({ pathname: "/shortcut/[id]", params: { id: shortcut.id, data: JSON.stringify(shortcut) } });
          }}
        >
          <Ionicons name="arrow-forward-circle" size={16} color={C.accent} />
          <Text style={styles.openBtnText}>Install Guide</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

export default function GeneratorScreen() {
  const insets = useSafeAreaInsets();
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GeneratedShortcut | null>(null);
  const [error, setError] = useState("");
  const inputRef = useRef<TextInput>(null);
  const { addShortcut } = useShortcuts();
  const glowAnim = useSharedValue(0);

  const glowStyle = useAnimatedStyle(() => ({
    shadowOpacity: withTiming(glowAnim.value ? 0.6 : 0, { duration: 300 }),
    shadowColor: C.accent,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  }));

  const generate = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || loading) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    setError("");
    setResult(null);
    glowAnim.value = 1;

    try {
      const res = await apiRequest("POST", "/api/generate-shortcut", { prompt: trimmed });
      const data = await res.json();
      const shortcut: GeneratedShortcut = {
        ...data.shortcut,
        id: Date.now().toString() + Math.random().toString(36).slice(2),
        prompt: trimmed,
        createdAt: Date.now(),
      };
      setResult(shortcut);
      addShortcut(shortcut);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: any) {
      setError("Generation failed. Please try again.");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
      glowAnim.value = 0;
    }
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.root, { backgroundColor: C.background }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={0}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingTop: topPad + 12, paddingBottom: bottomPad + 100, paddingHorizontal: 16 }}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View entering={FadeIn.delay(100)}>
            <Text style={styles.headline}>
              <Text style={{ color: C.accent }}>⌘</Text> Shortcut AI
            </Text>
            <Text style={styles.subline}>Describe any automation. Get a blueprint.</Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(150).springify()} style={[styles.inputWrap, glowStyle]}>
            <View style={styles.promptRow}>
              <Text style={styles.promptPrefix}>→</Text>
              <TextInput
                ref={inputRef}
                style={styles.input}
                placeholder="What should this shortcut do?"
                placeholderTextColor={C.textMuted}
                value={prompt}
                onChangeText={setPrompt}
                multiline
                onFocus={() => { glowAnim.value = 1; }}
                onBlur={() => { glowAnim.value = 0; }}
                onSubmitEditing={generate}
                returnKeyType="go"
                selectionColor={C.accent}
              />
            </View>
            <View style={styles.inputFooter}>
              <Text style={styles.charCount}>{prompt.length > 0 ? `${prompt.length} chars` : ""}</Text>
              <Pressable
                onPress={generate}
                disabled={loading || !prompt.trim()}
                style={({ pressed }) => [
                  styles.generateBtn,
                  (!prompt.trim() || loading) && styles.generateBtnDisabled,
                  pressed && { opacity: 0.8 },
                ]}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#0A0A0B" />
                ) : (
                  <>
                    <Ionicons name="flash" size={14} color="#0A0A0B" />
                    <Text style={styles.generateBtnText}>Generate</Text>
                  </>
                )}
              </Pressable>
            </View>
          </Animated.View>

          {!result && !loading && !error && (
            <Animated.View entering={FadeInDown.delay(250)} style={styles.suggestionsWrap}>
              <Text style={styles.suggestLabel}>Try these</Text>
              <View style={styles.pillsWrap}>
                {SUGGESTIONS.map((s) => (
                  <SuggestionPill key={s} label={s} onPress={() => setPrompt(s)} />
                ))}
              </View>
            </Animated.View>
          )}

          {loading && (
            <Animated.View entering={FadeIn} style={styles.loadingWrap}>
              <ActivityIndicator color={C.accent} />
              <Text style={styles.loadingText}>Building your shortcut...</Text>
              <View style={styles.loadingDots}>
                {["Analyzing prompt", "Structuring actions", "Finalizing steps"].map((t, i) => (
                  <View key={t} style={styles.loadingStep}>
                    <View style={[styles.loadingDot, { opacity: 0.3 + i * 0.25 }]} />
                    <Text style={styles.loadingStepText}>{t}</Text>
                  </View>
                ))}
              </View>
            </Animated.View>
          )}

          {error ? (
            <Animated.View entering={FadeIn} style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color={C.error} />
              <Text style={styles.errorText}>{error}</Text>
            </Animated.View>
          ) : null}

          {result && !loading && (
            <ShortcutCard shortcut={result} prompt={prompt} />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headline: {
    fontFamily: "Inter_700Bold",
    fontSize: 26,
    color: C.text,
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  subline: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: C.textSecondary,
    marginBottom: 24,
  },
  inputWrap: {
    backgroundColor: C.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
    padding: 14,
    marginBottom: 24,
  },
  promptRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  promptPrefix: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: C.accent,
    marginTop: 2,
  },
  input: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: C.text,
    minHeight: 48,
    lineHeight: 22,
  },
  inputFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
  },
  charCount: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: C.textMuted,
  },
  generateBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.accent,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  generateBtnDisabled: {
    opacity: 0.35,
  },
  generateBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: "#0A0A0B",
  },
  suggestionsWrap: { marginBottom: 24 },
  suggestLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    color: C.textMuted,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 10,
  },
  pillsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  pill: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  pillText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: C.textSecondary,
  },
  loadingWrap: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 12,
  },
  loadingText: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: C.textSecondary,
  },
  loadingDots: { gap: 6 },
  loadingStep: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  loadingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.accent,
  },
  loadingStepText: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: C.textMuted,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,92,92,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,92,92,0.25)",
    borderRadius: 10,
    padding: 12,
    gap: 8,
    marginBottom: 16,
  },
  errorText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: C.error,
    flex: 1,
  },
  card: {
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
    overflow: "hidden",
  },
  cardHeader: { padding: 16 },
  cardMeta: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 10,
    flexWrap: "wrap",
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "transparent",
  },
  badgeText: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    color: C.textSecondary,
  },
  cardName: {
    fontFamily: "Inter_700Bold",
    fontSize: 20,
    color: C.text,
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  cardDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: C.textSecondary,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: C.surfaceBorder,
    marginHorizontal: 0,
  },
  sectionLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 10,
    color: C.textMuted,
    letterSpacing: 1.2,
    padding: 16,
    paddingBottom: 8,
  },
  stepRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingBottom: 14,
    gap: 12,
  },
  stepLeft: {
    alignItems: "center",
    width: 28,
  },
  stepLine: {
    position: "absolute",
    top: 22,
    bottom: -14,
    width: 1,
    backgroundColor: C.surfaceBorder,
    left: 13,
  },
  stepLineLast: { display: "none" },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: C.surfaceElevated,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  stepContent: { flex: 1, paddingTop: 4 },
  stepAction: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: C.text,
    marginBottom: 2,
  },
  stepDetail: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: C.textSecondary,
    lineHeight: 17,
  },
  tipRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  tipText: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: C.textSecondary,
    flex: 1,
    lineHeight: 18,
  },
  appsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  appChip: {
    backgroundColor: C.surfaceElevated,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
  },
  appChipText: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: C.textSecondary,
  },
  cardActions: {
    flexDirection: "row",
    gap: 10,
    margin: 16,
    marginTop: 12,
  },
  installBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.accent,
    padding: 13,
    borderRadius: 10,
    gap: 7,
  },
  installBtnSuccess: {
    backgroundColor: C.success,
  },
  installBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: "#0A0A0B",
  },
  openBtn: {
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
  openBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: C.accent,
  },
});
