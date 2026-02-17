import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  TextInput,
  ScrollView,
  Keyboard,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
  Ionicons,
  MaterialCommunityIcons,
  Feather,
} from "@expo/vector-icons";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
  FadeIn,
  FadeInUp,
} from "react-native-reanimated";
import Colors from "@/constants/colors";
import { useCallBridge } from "@/lib/CallBridgeContext";

function AudioWaveBar() {
  const height = useSharedValue(8);

  useEffect(() => {
    const minH = 6 + Math.random() * 6;
    const maxH = 20 + Math.random() * 20;
    const duration = 300 + Math.random() * 400;

    height.value = withRepeat(
      withSequence(
        withTiming(maxH, { duration, easing: Easing.inOut(Easing.ease) }),
        withTiming(minH, { duration, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    height: height.value,
  }));

  return <Animated.View style={[styles.waveBar, style]} />;
}

function PulseRing({ delay, size }: { delay: number; size: number }) {
  const scale = useSharedValue(0.8);
  const opacity = useSharedValue(0.4);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.5, { duration: 2000 + delay }),
        withTiming(0.8, { duration: 2000 + delay })
      ),
      -1,
      true
    );
    opacity.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 2000 + delay }),
        withTiming(0.4, { duration: 2000 + delay })
      ),
      -1,
      true
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 1.5,
          borderColor: Colors.dark.teal,
        },
        style,
      ]}
    />
  );
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export default function RoomScreen() {
  const insets = useSafeAreaInsets();
  const [callerInput, setCallerInput] = useState("");
  const {
    role,
    roomCode,
    connectionStatus,
    peerConnected,
    callActive,
    callerNumber,
    callDuration,
    isMuted,
    toggleMute,
    volume,
    setVolume,
    disconnect,
    startCall,
    endCall,
    errorMessage,
  } = useCallBridge();

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const handleBack = () => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    disconnect();
    router.back();
  };

  const handleForwardCall = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Keyboard.dismiss();
    if (callActive) {
      endCall();
    } else {
      const number = callerInput.trim() || "Incoming Call";
      startCall(number);
      setCallerInput("");
    }
  };

  const handleMute = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleMute();
  };

  const isConnected = connectionStatus === "connected";
  const statusColor = isConnected
    ? peerConnected
      ? Colors.dark.success
      : Colors.dark.warning
    : connectionStatus === "error"
    ? Colors.dark.error
    : Colors.dark.textTertiary;

  const statusLabel = isConnected
    ? peerConnected
      ? role === "forwarder"
        ? "iPhone Connected"
        : "Android Connected"
      : role === "forwarder"
      ? "Waiting for iPhone..."
      : "Waiting for Android..."
    : connectionStatus === "connecting"
    ? "Connecting..."
    : connectionStatus === "error"
    ? "Connection Error"
    : "Disconnected";

  const isForwarder = role === "forwarder";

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
        <Text style={styles.headerTitle}>
          {isForwarder ? "Android (SIM)" : "iPhone (Receiver)"}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeIn.duration(600)} style={styles.roomCodeSection}>
          <Text style={styles.roomCodeLabel}>Room Code</Text>
          <View style={styles.roomCodeBox}>
            {(roomCode || "------").split("").map((char, i) => (
              <View key={i} style={styles.roomCodeChar}>
                <Text style={styles.roomCodeCharText}>{char}</Text>
              </View>
            ))}
          </View>
          {isForwarder && (
            <Text style={styles.shareHint}>
              Enter this code on your iPhone to pair
            </Text>
          )}
        </Animated.View>

        <Animated.View entering={FadeInUp.duration(500).delay(200)} style={styles.statusRow}>
          <View style={[styles.statusIndicator, { backgroundColor: statusColor }]} />
          <Text style={styles.statusLabel}>{statusLabel}</Text>
        </Animated.View>

        {errorMessage ? (
          <Animated.View entering={FadeIn} style={styles.errorBox}>
            <Feather name="alert-triangle" size={16} color={Colors.dark.error} />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </Animated.View>
        ) : null}

        {callActive ? (
          <Animated.View entering={FadeIn.duration(400)} style={styles.callActiveSection}>
            <View style={styles.pulseContainer}>
              <PulseRing delay={0} size={100} />
              <PulseRing delay={400} size={130} />
              <PulseRing delay={800} size={160} />
              <View style={styles.callIconCenter}>
                <Ionicons name="call" size={32} color={Colors.dark.teal} />
              </View>
            </View>

            <Text style={styles.callStatusText}>
              {isForwarder ? "Forwarding to iPhone" : "Receiving from Android"}
            </Text>
            <Text style={styles.callerNumber}>{callerNumber}</Text>
            <Text style={styles.callTimer}>{formatDuration(callDuration)}</Text>

            <View style={styles.audioWaveContainer}>
              {Array.from({ length: 12 }).map((_, i) => (
                <AudioWaveBar key={i} />
              ))}
            </View>

            <Text style={styles.audioHint}>
              {isForwarder
                ? "Put phone call on speaker \u2014 mic captures audio"
                : "Speak into mic \u2014 your voice reaches the caller"}
            </Text>
          </Animated.View>
        ) : !callActive && peerConnected ? (
          <Animated.View entering={FadeIn.duration(400)} style={styles.readySection}>
            <View style={styles.readyIconWrap}>
              <MaterialCommunityIcons
                name="wifi-check"
                size={40}
                color={Colors.dark.success}
              />
            </View>
            <Text style={styles.readyText}>
              {isForwarder ? "Devices paired" : "Connected to Android"}
            </Text>
            <Text style={styles.readySubtext}>
              {isForwarder
                ? "When you get a call, answer on speaker and tap Forward below"
                : "When a call comes in on the Android, it will appear here automatically"}
            </Text>

            {isForwarder && (
              <View style={styles.forwardSection}>
                <Text style={styles.forwardLabel}>Caller Number (optional)</Text>
                <TextInput
                  style={styles.callerInput}
                  value={callerInput}
                  onChangeText={setCallerInput}
                  placeholder="e.g. +1 555-123-4567"
                  placeholderTextColor={Colors.dark.textTertiary}
                  keyboardType="phone-pad"
                />
              </View>
            )}
          </Animated.View>
        ) : !peerConnected && isConnected ? (
          <Animated.View entering={FadeIn.duration(400)} style={styles.waitingSection}>
            <View style={styles.waitingIconWrap}>
              <MaterialCommunityIcons
                name="link-variant"
                size={36}
                color={Colors.dark.warning}
              />
            </View>
            <Text style={styles.waitingText}>
              {isForwarder
                ? "Open the app on your iPhone and enter the room code above"
                : "Waiting for the Android to come online..."}
            </Text>
          </Animated.View>
        ) : null}
      </ScrollView>

      <View style={[styles.controls, { paddingBottom: insets.bottom + webBottomInset + 20 }]}>
        {isForwarder && peerConnected && (
          <Pressable
            onPress={handleForwardCall}
            style={({ pressed }) => [
              styles.controlBtn,
              {
                backgroundColor: callActive ? Colors.dark.error : Colors.dark.teal,
              },
              pressed && { opacity: 0.8, transform: [{ scale: 0.97 }] },
            ]}
          >
            <MaterialCommunityIcons
              name={callActive ? "phone-hangup" : "phone-forward"}
              size={22}
              color="#fff"
            />
            <Text style={styles.controlBtnText}>
              {callActive ? "Stop Forwarding" : "Forward Call"}
            </Text>
          </Pressable>
        )}

        <View style={styles.controlRow}>
          <Pressable
            onPress={handleMute}
            style={({ pressed }) => [
              styles.circleBtn,
              isMuted && { backgroundColor: Colors.dark.error, borderColor: Colors.dark.error },
              pressed && { opacity: 0.8 },
            ]}
          >
            <Ionicons
              name={isMuted ? "mic-off" : "mic"}
              size={22}
              color={Colors.dark.text}
            />
          </Pressable>

          <Pressable
            onPress={handleBack}
            style={({ pressed }) => [
              styles.endBtn,
              pressed && { opacity: 0.8, transform: [{ scale: 0.95 }] },
            ]}
          >
            <MaterialCommunityIcons
              name="phone-hangup"
              size={26}
              color="#fff"
            />
          </Pressable>

          <Pressable
            onPress={() => {
              if (Platform.OS !== "web") Haptics.selectionAsync();
              setVolume(volume === 0 ? 80 : 0);
            }}
            style={({ pressed }) => [
              styles.circleBtn,
              volume === 0 && { backgroundColor: Colors.dark.inactive },
              pressed && { opacity: 0.8 },
            ]}
          >
            <Ionicons
              name={volume === 0 ? "volume-mute" : "volume-high"}
              size={22}
              color={Colors.dark.text}
            />
          </Pressable>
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
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  roomCodeSection: {
    alignItems: "center",
    marginTop: 16,
    marginBottom: 20,
  },
  roomCodeLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.textSecondary,
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: 2,
  },
  roomCodeBox: {
    flexDirection: "row",
    gap: 8,
  },
  roomCodeChar: {
    width: 42,
    height: 50,
    borderRadius: 12,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: "center",
    justifyContent: "center",
  },
  roomCodeCharText: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.teal,
  },
  shareHint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textTertiary,
    marginTop: 10,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 20,
  },
  statusIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusLabel: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.textSecondary,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255, 82, 82, 0.1)",
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.error,
    flex: 1,
  },
  callActiveSection: {
    alignItems: "center",
    marginTop: 10,
  },
  pulseContainer: {
    width: 160,
    height: 160,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  callIconCenter: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "rgba(0, 212, 170, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  callStatusText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.teal,
    textTransform: "uppercase",
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  callerNumber: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: Colors.dark.text,
    marginBottom: 4,
  },
  callTimer: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.tealDim,
    marginBottom: 24,
  },
  audioWaveContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    height: 44,
    marginBottom: 16,
  },
  waveBar: {
    width: 4,
    borderRadius: 2,
    backgroundColor: Colors.dark.teal,
    minHeight: 4,
  },
  audioHint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textTertiary,
    textAlign: "center",
    lineHeight: 18,
    paddingHorizontal: 20,
  },
  readySection: {
    alignItems: "center",
    marginTop: 24,
  },
  readyIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(0, 230, 118, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  readyText: {
    fontSize: 20,
    fontFamily: "Inter_600SemiBold",
    color: Colors.dark.text,
    marginBottom: 8,
  },
  readySubtext: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
    lineHeight: 21,
    paddingHorizontal: 10,
    marginBottom: 24,
  },
  forwardSection: {
    width: "100%",
    paddingHorizontal: 8,
  },
  forwardLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.dark.textSecondary,
    marginBottom: 8,
  },
  callerInput: {
    height: 48,
    backgroundColor: Colors.dark.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.text,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  waitingSection: {
    alignItems: "center",
    marginTop: 40,
    paddingHorizontal: 20,
  },
  waitingIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(255, 183, 77, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  waitingText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
    lineHeight: 21,
  },
  controls: {
    paddingHorizontal: 24,
    gap: 16,
  },
  controlBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 52,
    borderRadius: 16,
  },
  controlBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  controlRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 24,
  },
  circleBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: "center",
    justifyContent: "center",
  },
  endBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.dark.error,
    alignItems: "center",
    justifyContent: "center",
  },
});
