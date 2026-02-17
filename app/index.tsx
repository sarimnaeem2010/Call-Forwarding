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
  const [joinCode, setJoinCode] = useState("");
  const [showJoinInput, setShowJoinInput] = useState(false);
  const { connect, connectionStatus, callHistory } = useCallBridge();
  const inputRef = useRef<TextInput>(null);

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const handleAndroidSetup = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    connect("forwarder");
    router.push("/room");
  };

  const handleiPhoneSetup = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowJoinInput(true);
    setTimeout(() => inputRef.current?.focus(), 300);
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
          <Text style={styles.title}>Pick up SIM calls{"\n"}from your iPhone</Text>
          <Text style={styles.subtitle}>
            When someone calls your Android, answer and talk from your iPhone over Wi-Fi or hotspot
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(600).delay(300)} style={styles.howItWorks}>
          <View style={styles.stepRow}>
            <View style={styles.stepNum}><Text style={styles.stepNumText}>1</Text></View>
            <Text style={styles.stepText}>Android gets a call {"\u2192"} answer on speaker</Text>
          </View>
          <View style={styles.stepRow}>
            <View style={styles.stepNum}><Text style={styles.stepNumText}>2</Text></View>
            <Text style={styles.stepText}>Tap Forward {"\u2192"} audio streams to iPhone</Text>
          </View>
          <View style={styles.stepRow}>
            <View style={styles.stepNum}><Text style={styles.stepNumText}>3</Text></View>
            <Text style={styles.stepText}>Talk from iPhone {"\u2192"} voice goes back to caller</Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(600).delay(500)} style={styles.roleCards}>
          <Pressable
            onPress={handleAndroidSetup}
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
              <View style={styles.roleCardTop}>
                <View style={styles.roleCardIconWrap}>
                  <MaterialCommunityIcons
                    name="cellphone"
                    size={24}
                    color={Colors.dark.teal}
                  />
                </View>
                <View style={styles.roleCardInfo}>
                  <Text style={styles.roleCardTitle}>Android (SIM Phone)</Text>
                  <Text style={styles.roleCardDesc}>
                    This device has the SIM card and receives calls
                  </Text>
                </View>
              </View>
              <View style={styles.roleCardAction}>
                <Text style={[styles.roleCardActionText, { color: Colors.dark.teal }]}>
                  Create Room
                </Text>
                <Ionicons name="arrow-forward" size={16} color={Colors.dark.teal} />
              </View>
            </LinearGradient>
          </Pressable>

          <Pressable
            onPress={handleiPhoneSetup}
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
              <View style={styles.roleCardTop}>
                <View style={styles.roleCardIconWrap}>
                  <MaterialCommunityIcons
                    name="apple"
                    size={24}
                    color={Colors.dark.coral}
                  />
                </View>
                <View style={styles.roleCardInfo}>
                  <Text style={styles.roleCardTitle}>iPhone (Receiver)</Text>
                  <Text style={styles.roleCardDesc}>
                    Pick up forwarded calls and talk from this device
                  </Text>
                </View>
              </View>
              <View style={styles.roleCardAction}>
                <Text style={[styles.roleCardActionText, { color: Colors.dark.coral }]}>
                  Join with Code
                </Text>
                <Ionicons name="arrow-forward" size={16} color={Colors.dark.coral} />
              </View>
            </LinearGradient>
          </Pressable>
        </Animated.View>

        {showJoinInput && (
          <Animated.View entering={FadeInDown.duration(400)} style={styles.joinSection}>
            <Text style={styles.joinLabel}>Enter Room Code from Android</Text>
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
    top: "25%",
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
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
    lineHeight: 36,
    letterSpacing: -0.8,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: 21,
    marginBottom: 20,
  },
  howItWorks: {
    backgroundColor: Colors.dark.surface,
    borderRadius: 14,
    padding: 16,
    gap: 12,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(0, 212, 170, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.teal,
  },
  stepText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: 18,
  },
  roleCards: {
    gap: 12,
  },
  roleCard: {
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  roleCardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  roleCardGradient: {
    padding: 18,
    gap: 14,
  },
  roleCardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  roleCardIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  roleCardInfo: {
    flex: 1,
  },
  roleCardTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
    marginBottom: 3,
  },
  roleCardDesc: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: 17,
  },
  roleCardAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-end",
  },
  roleCardActionText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  joinSection: {
    marginTop: 16,
    padding: 18,
    borderRadius: 16,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  joinLabel: {
    fontSize: 13,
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
