import React, { useState } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  Layout,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import Colors from "@/constants/colors";
import { useShortcuts, type GeneratedShortcut } from "@/contexts/ShortcutContext";

const C = Colors.dark;

const CATEGORY_COLORS: Record<string, string> = {
  Media: "#FF6B6B",
  Productivity: C.accent,
  Social: "#FF9F43",
  Utility: "#7B61FF",
  "File Management": "#00E5A0",
  Communication: "#FFB830",
  Web: "#FF6B6B",
  System: "#A0A0B8",
};

function HistoryItem({
  item,
  onDelete,
  index,
}: {
  item: GeneratedShortcut;
  onDelete: () => void;
  index: number;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const categoryColor = CATEGORY_COLORS[item.category] ?? C.accent;
  const date = new Date(item.createdAt);
  const dateStr = date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const timeStr = date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 50).springify()}
      exiting={FadeOut.duration(200)}
      layout={Layout.springify()}
    >
      <Pressable
        onPress={() => {
          scale.value = withSpring(0.97, {}, () => { scale.value = withSpring(1); });
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push({ pathname: "/shortcut/[id]", params: { id: item.id, data: JSON.stringify(item) } });
        }}
        onLongPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          Alert.alert("Delete Shortcut", `Remove "${item.name}"?`, [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: onDelete },
          ]);
        }}
      >
        <Animated.View style={[styles.historyItem, animStyle]}>
          <View style={[styles.categoryDot, { backgroundColor: categoryColor }]} />
          <View style={styles.itemBody}>
            <View style={styles.itemTop}>
              <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.itemDate}>{dateStr}</Text>
            </View>
            <Text style={styles.itemPrompt} numberOfLines={1}>{item.prompt}</Text>
            <View style={styles.itemMeta}>
              <View style={[styles.miniTag, { borderColor: categoryColor + "40" }]}>
                <Text style={[styles.miniTagText, { color: categoryColor }]}>{item.category}</Text>
              </View>
              <Text style={styles.itemSteps}>{item.steps.length} actions</Text>
            </View>
          </View>
          <Feather name="chevron-right" size={16} color={C.textMuted} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

function EmptyHistory() {
  return (
    <Animated.View entering={FadeIn.delay(100)} style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name="flash-outline" size={36} color={C.textMuted} />
      </View>
      <Text style={styles.emptyTitle}>No shortcuts yet</Text>
      <Text style={styles.emptyDesc}>
        Generate your first shortcut from the Generate tab
      </Text>
    </Animated.View>
  );
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { history, deleteShortcut, clearHistory } = useShortcuts();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const handleClearAll = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Alert.alert("Clear History", "Remove all saved shortcuts?", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear All", style: "destructive", onPress: clearHistory },
    ]);
  };

  return (
    <View style={[styles.root, { backgroundColor: C.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <Text style={styles.title}>History</Text>
        {history.length > 0 && (
          <Pressable onPress={handleClearAll} style={styles.clearBtn}>
            <Feather name="trash-2" size={15} color={C.textMuted} />
          </Pressable>
        )}
      </View>

      {history.length === 0 ? (
        <EmptyHistory />
      ) : (
        <FlatList
          data={history}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <HistoryItem
              item={item}
              index={index}
              onDelete={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                deleteShortcut(item.id);
              }}
            />
          )}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingBottom: bottomPad + 100,
            gap: 8,
          }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <Animated.View entering={FadeIn} style={styles.countRow}>
              <Text style={styles.countText}>
                {history.length} shortcut{history.length !== 1 ? "s" : ""}
              </Text>
            </Animated.View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 26,
    color: C.text,
    letterSpacing: -0.5,
  },
  clearBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.surfaceBorder,
  },
  countRow: { marginBottom: 8 },
  countText: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: C.textMuted,
  },
  historyItem: {
    backgroundColor: C.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    flexShrink: 0,
  },
  itemBody: { flex: 1, gap: 4 },
  itemTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  itemName: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: C.text,
    flex: 1,
  },
  itemDate: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: C.textMuted,
  },
  itemPrompt: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: C.textSecondary,
  },
  itemMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 2,
  },
  miniTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  miniTagText: {
    fontFamily: "Inter_500Medium",
    fontSize: 10,
  },
  itemSteps: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: C.textMuted,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 32,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 18,
    color: C.text,
  },
  emptyDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: C.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
});
