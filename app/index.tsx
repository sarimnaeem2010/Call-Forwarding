import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  Platform,
  Keyboard,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  withSequence,
  withDelay,
  Easing,
  FadeIn,
  FadeInDown,
} from "react-native-reanimated";
import Colors from "@/constants/colors";
import { useCallBridge, DeviceRole } from "@/lib/CallBridgeContext";

function PulsingOrb({ delay = 0 }: { delay?: number }) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.3);

  useEffect(() => {
    scale.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1.6, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );
    opacity.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(0.1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.3, { duration: 2000, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={[styles.orb, style]}>
      <LinearGradient
        colors={[Colors.dark.teal, Colors.dark.accent]}
        style={styles.orbGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
    </Animated.View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [selectedRole, setSelectedRole] = useState<DeviceRole | null>(null);
  const [joinCode, setJoinCode] = useState("");
  const [showJoinInput, setShowJoinInput] = useState(false);
  const { connect, connectionStatus, callHistory } = useCallBridge();
  const inputRef = useRef<TextInput>(null);

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const handleRoleSelect = (role: DeviceRole) => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelectedRole(role);

    if (role === "forwarder") {
      connect(role);
      router.push("/room");
    } else {
      setShowJoinInput(true);
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  };

  const handleJoinRoom = () => {
    if (joinCode.length < 4) return;
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Keyboard.dismiss();
    connect("receiver", joinCode);
    router.push("/room");
  };

  const handleViewHistory = () => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    router.push("/history");
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <LinearGradient
        colors={[Colors.dark.background, "#0D1225", Colors.dark.background]}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.orbContainer}>
        <PulsingOrb delay={0} />
        <PulsingOrb delay={700} />
        <PulsingOrb delay={1400} />
      </View>

      <View style={styles.header}>
        <Animated.View entering={FadeIn.duration(800)}>
          <View style={styles.logoRow}>
            <View style={styles.logoIcon}>
              <Ionicons name="call" size={22} color={Colors.dark.teal} />
            </View>
            <Text style={styles.logoText}>CallBridge</Text>
          </View>
        </Animated.View>

        {callHistory.length > 0 && (
          <Pressable onPress={handleViewHistory} style={styles.historyBtn}>
            <Feather name="clock" size={20} color={Colors.dark.textSecondary} />
          </Pressable>
        )}
      </View>

      <View style={styles.content}>
        <Animated.View entering={FadeInDown.duration(600).delay(200)}>
          <Text style={styles.title}>Forward calls{"\n"}between devices</Text>
          <Text style={styles.subtitle}>
            Stream phone call audio in real-time over Wi-Fi or hotspot
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(600).delay(400)} style={styles.roleCards}>
          <Pressable
            onPress={() => handleRoleSelect("forwarder")}
            style={({ pressed }) => [
              styles.roleCard,
              pressed && styles.roleCardPressed,
            ]}
          >
            <LinearGradient
              colors={["#0F2A2A", "#0A1E1E"]}
              style={styles.roleCardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.roleCardIconWrap}>
                <MaterialCommunityIcons
                  name="phone-forward"
                  size={28}
                  color={Colors.dark.teal}
                />
              </View>
              <Text style={styles.roleCardTitle}>Forwarder</Text>
              <Text style={styles.roleCardDesc}>
                Create a room and forward incoming call audio to the receiver
              </Text>
              <View style={styles.roleCardAction}>
                <Text style={[styles.roleCardActionText, { color: Colors.dark.teal }]}>
                  Create Room
                </Text>
                <Ionicons name="arrow-forward" size={16} color={Colors.dark.teal} />
              </View>
            </LinearGradient>
          </Pressable>

          <Pressable
            onPress={() => handleRoleSelect("receiver")}
            style={({ pressed }) => [
              styles.roleCard,
              pressed && styles.roleCardPressed,
            ]}
          >
            <LinearGradient
              colors={["#1A1530", "#140F25"]}
              style={styles.roleCardGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.roleCardIconWrap}>
                <MaterialCommunityIcons
                  name="phone-in-talk"
                  size={28}
                  color={Colors.dark.coral}
                />
              </View>
              <Text style={styles.roleCardTitle}>Receiver</Text>
              <Text style={styles.roleCardDesc}>
                Join a room and listen to forwarded call audio in real-time
              </Text>
              <View style={styles.roleCardAction}>
                <Text style={[styles.roleCardActionText, { color: Colors.dark.coral }]}>
                  Join Room
                </Text>
                <Ionicons name="arrow-forward" size={16} color={Colors.dark.coral} />
              </View>
            </LinearGradient>
          </Pressable>
        </Animated.View>

        {showJoinInput && (
          <Animated.View entering={FadeInDown.duration(400)} style={styles.joinSection}>
            <Text style={styles.joinLabel}>Enter Room Code</Text>
            <View style={styles.joinInputRow}>
              <TextInput
                ref={inputRef}
                style={styles.joinInput}
                value={joinCode}
                onChangeText={(t) => setJoinCode(t.toUpperCase())}
                placeholder="ABC123"
                placeholderTextColor={Colors.dark.textTertiary}
                autoCapitalize="characters"
                maxLength={6}
                autoCorrect={false}
              />
              <Pressable
                onPress={handleJoinRoom}
                style={({ pressed }) => [
                  styles.joinBtn,
                  joinCode.length < 4 && styles.joinBtnDisabled,
                  pressed && { opacity: 0.8 },
                ]}
                disabled={joinCode.length < 4}
              >
                <Ionicons name="arrow-forward" size={22} color="#fff" />
              </Pressable>
            </View>
          </Animated.View>
        )}
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + webBottomInset + 16 }]}>
        <View style={styles.statusDot}>
          <View
            style={[
              styles.dot,
              {
                backgroundColor:
                  connectionStatus === "connected"
                    ? Colors.dark.success
                    : Colors.dark.textTertiary,
              },
            ]}
          />
          <Text style={styles.statusText}>
            {connectionStatus === "connected"
              ? "Server Online"
              : "Ready to Connect"}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  orbContainer: {
    position: "absolute",
    top: "30%",
    left: "50%",
    marginLeft: -60,
    width: 120,
    height: 120,
    alignItems: "center",
    justifyContent: "center",
  },
  orb: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  orbGradient: {
    width: "100%",
    height: "100%",
    borderRadius: 60,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logoIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(0, 212, 170, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
    letterSpacing: -0.5,
  },
  historyBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "center",
  },
  title: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
    lineHeight: 40,
    letterSpacing: -1,
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: 22,
    marginBottom: 36,
  },
  roleCards: {
    gap: 14,
  },
  roleCard: {
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  roleCardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  roleCardGradient: {
    padding: 20,
  },
  roleCardIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  roleCardTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
    marginBottom: 6,
  },
  roleCardDesc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: 19,
    marginBottom: 16,
  },
  roleCardAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  roleCardActionText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  joinSection: {
    marginTop: 20,
    padding: 20,
    borderRadius: 18,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  joinLabel: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
    marginBottom: 12,
  },
  joinInputRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  joinInput: {
    flex: 1,
    height: 50,
    backgroundColor: Colors.dark.surfaceElevated,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
    letterSpacing: 4,
    textAlign: "center",
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  joinBtn: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: Colors.dark.coral,
    alignItems: "center",
    justifyContent: "center",
  },
  joinBtnDisabled: {
    backgroundColor: Colors.dark.inactive,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    alignItems: "center",
  },
  statusDot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textTertiary,
  },
});
