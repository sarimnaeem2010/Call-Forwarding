import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import Colors from "@/constants/colors";
import { useCallBridge, CallHistoryEntry } from "@/lib/CallBridgeContext";

function formatDate(timestamp: number): string {
  const d = new Date(timestamp);
  const now = new Date();
  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();

  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (isToday) return `Today, ${time}`;

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday =
    d.getDate() === yesterday.getDate() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getFullYear() === yesterday.getFullYear();

  if (isYesterday) return `Yesterday, ${time}`;

  return `${d.toLocaleDateString([], { month: "short", day: "numeric" })}, ${time}`;
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
}

function HistoryItem({ item }: { item: CallHistoryEntry }) {
  const isForwarder = item.role === "forwarder";

  return (
    <Animated.View entering={FadeInDown.duration(300)}>
      <View style={styles.historyItem}>
        <View
          style={[
            styles.historyIcon,
            {
              backgroundColor: isForwarder
                ? "rgba(0, 212, 170, 0.12)"
                : "rgba(108, 122, 255, 0.12)",
            },
          ]}
        >
          <MaterialCommunityIcons
            name={isForwarder ? "phone-forward" : "phone-in-talk"}
            size={20}
            color={isForwarder ? Colors.dark.teal : Colors.dark.accent}
          />
        </View>
        <View style={styles.historyContent}>
          <Text style={styles.historyNumber}>{item.callerNumber}</Text>
          <Text style={styles.historyMeta}>
            {formatDate(item.startTime)} {" \u00B7 "} {formatDuration(item.duration)}
          </Text>
        </View>
        <View style={styles.historyBadge}>
          <Text
            style={[
              styles.historyBadgeText,
              { color: isForwarder ? Colors.dark.teal : Colors.dark.accent },
            ]}
          >
            {isForwarder ? "FWD" : "RCV"}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { callHistory, clearHistory } = useCallBridge();

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const handleBack = () => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    router.back();
  };

  const handleClear = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    clearHistory();
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <LinearGradient
        colors={[Colors.dark.background, "#0D1225", Colors.dark.background]}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={Colors.dark.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Call History</Text>
        {callHistory.length > 0 ? (
          <Pressable onPress={handleClear} style={styles.clearBtn}>
            <Feather name="trash-2" size={18} color={Colors.dark.error} />
          </Pressable>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      {callHistory.length === 0 ? (
        <Animated.View entering={FadeIn.duration(600)} style={styles.emptyState}>
          <View style={styles.emptyIcon}>
            <Feather name="phone-missed" size={40} color={Colors.dark.textTertiary} />
          </View>
          <Text style={styles.emptyTitle}>No calls yet</Text>
          <Text style={styles.emptySubtext}>
            Forwarded and received calls will appear here
          </Text>
        </Animated.View>
      ) : (
        <FlatList
          data={callHistory}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <HistoryItem item={item} />}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + webBottomInset + 20 },
          ]}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
  },
  clearBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 80,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.dark.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  historyItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
  },
  historyIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  historyContent: {
    flex: 1,
  },
  historyNumber: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
    marginBottom: 3,
  },
  historyMeta: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
  },
  historyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: Colors.dark.surface,
  },
  historyBadgeText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.dark.border,
    marginLeft: 58,
  },
});
