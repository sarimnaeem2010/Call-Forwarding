import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useMemo,
  ReactNode,
  useEffect,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

export type DeviceRole = "forwarder" | "receiver";

export type ConnectionStatus = "disconnected" | "connecting" | "connected" | "error";

export interface CallHistoryEntry {
  id: string;
  callerNumber: string;
  startTime: number;
  duration: number;
  role: DeviceRole;
  roomCode: string;
}

interface CallBridgeContextValue {
  role: DeviceRole | null;
  setRole: (role: DeviceRole | null) => void;
  roomCode: string;
  setRoomCode: (code: string) => void;
  connectionStatus: ConnectionStatus;
  peerConnected: boolean;
  callActive: boolean;
  callerNumber: string;
  callDuration: number;
  isMuted: boolean;
  toggleMute: () => void;
  volume: number;
  setVolume: (v: number) => void;
  connect: (role: DeviceRole, code?: string) => void;
  disconnect: () => void;
  startCall: (callerNumber: string) => void;
  endCall: () => void;
  callHistory: CallHistoryEntry[];
  clearHistory: () => void;
  errorMessage: string;
}

const CallBridgeContext = createContext<CallBridgeContextValue | null>(null);

const HISTORY_KEY = "@callbridge_history";

function getWsUrl(): string {
  const rawDomain = process.env.EXPO_PUBLIC_DOMAIN;

  if (!rawDomain) {
    return "ws://localhost:5000/ws";
  }

  try {
    const apiUrl = new URL(`https://${rawDomain}`);
    const wsProto = apiUrl.protocol === "https:" ? "wss:" : "ws:";
    return `${wsProto}//${apiUrl.host}/ws`;
  } catch {
    const domain = rawDomain.replace(/:5000$/, "").replace(/:443$/, "");
    return `wss://${domain}/ws`;
  }
}

export function CallBridgeProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<DeviceRole | null>(null);
  const [roomCode, setRoomCode] = useState("");
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("disconnected");
  const [peerConnected, setPeerConnected] = useState(false);
  const [callActive, setCallActive] = useState(false);
  const [callerNumber, setCallerNumber] = useState("");
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(80);
  const [callHistory, setCallHistory] = useState<CallHistoryEntry[]>([]);
  const [errorMessage, setErrorMessage] = useState("");

  const wsRef = useRef<WebSocket | null>(null);
  const callTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const callStartRef = useRef<number>(0);
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const intentionalDisconnectRef = useRef(false);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentRoleRef = useRef<DeviceRole | null>(null);
  const currentCodeRef = useRef<string>("");

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    if (callActive) {
      callStartRef.current = Date.now();
      callTimerRef.current = setInterval(() => {
        setCallDuration(Math.floor((Date.now() - callStartRef.current) / 1000));
      }, 1000);
    } else {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
        callTimerRef.current = null;
      }
      setCallDuration(0);
    }
    return () => {
      if (callTimerRef.current) clearInterval(callTimerRef.current);
    };
  }, [callActive]);

  const loadHistory = async () => {
    try {
      const stored = await AsyncStorage.getItem(HISTORY_KEY);
      if (stored) setCallHistory(JSON.parse(stored));
    } catch {}
  };

  const saveHistory = async (entries: CallHistoryEntry[]) => {
    try {
      await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
    } catch {}
  };

  const addToHistory = useCallback(
    (entry: CallHistoryEntry) => {
      setCallHistory((prev) => {
        const updated = [entry, ...prev].slice(0, 50);
        saveHistory(updated);
        return updated;
      });
    },
    []
  );

  const clearHistory = useCallback(async () => {
    setCallHistory([]);
    await AsyncStorage.removeItem(HISTORY_KEY);
  }, []);

  const connect = useCallback(
    (selectedRole: DeviceRole, code?: string) => {
      if (wsRef.current) {
        wsRef.current.close();
      }

      intentionalDisconnectRef.current = false;
      currentRoleRef.current = selectedRole;
      currentCodeRef.current = code || "";
      setRole(selectedRole);
      setConnectionStatus("connecting");
      setErrorMessage("");

      const wsUrl = getWsUrl();
      console.log("[CallBridge] Connecting to:", wsUrl);
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log("[CallBridge] WebSocket connected");
        setConnectionStatus("connected");

        if (selectedRole === "forwarder" && !code) {
          ws.send(JSON.stringify({ type: "create_room" }));
        } else if (code) {
          ws.send(
            JSON.stringify({ type: "join_room", code: code.toUpperCase(), role: selectedRole })
          );
        }

        pingIntervalRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "ping" }));
          }
        }, 15000);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string);

          switch (msg.type) {
            case "room_created":
              setRoomCode(msg.code);
              currentCodeRef.current = msg.code;
              break;

            case "room_joined":
              setRoomCode(msg.code);
              currentCodeRef.current = msg.code;
              setPeerConnected(msg.peerConnected);
              break;

            case "peer_connected":
              setPeerConnected(true);
              break;

            case "peer_disconnected":
              setPeerConnected(false);
              if (callActive) {
                setCallActive(false);
              }
              break;

            case "call_started":
              setCallActive(true);
              setCallerNumber(msg.callerNumber || "Unknown");
              break;

            case "call_ended":
              setCallActive(false);
              if (msg.callerNumber && msg.duration > 0) {
                addToHistory({
                  id:
                    Date.now().toString() +
                    Math.random().toString(36).substr(2, 9),
                  callerNumber: msg.callerNumber,
                  startTime: Date.now() - msg.duration * 1000,
                  duration: msg.duration,
                  role: selectedRole,
                  roomCode: roomCode || code || "",
                });
              }
              setCallerNumber("");
              break;

            case "mute_changed":
              break;

            case "error":
              setErrorMessage(msg.message);
              setConnectionStatus("error");
              break;

            case "pong":
              break;
          }
        } catch {}
      };

      ws.onerror = (e: any) => {
        console.log("[CallBridge] WebSocket error:", e?.message || "unknown");
        setConnectionStatus("error");
        setErrorMessage("Connection failed. Make sure both devices are on the same network or connected to the internet.");
      };

      ws.onclose = (e: any) => {
        console.log("[CallBridge] WebSocket closed, code:", e?.code, "reason:", e?.reason);
        if (pingIntervalRef.current) {
          clearInterval(pingIntervalRef.current);
          pingIntervalRef.current = null;
        }

        if (!intentionalDisconnectRef.current && currentRoleRef.current) {
          setConnectionStatus("connecting");
          console.log("[CallBridge] Reconnecting in 2s...");
          reconnectTimeoutRef.current = setTimeout(() => {
            const savedRole = currentRoleRef.current;
            const savedCode = currentCodeRef.current;
            if (savedRole && !intentionalDisconnectRef.current) {
              connect(savedRole, savedCode || undefined);
            }
          }, 2000);
        } else {
          setConnectionStatus("disconnected");
          setPeerConnected(false);
        }
      };
    },
    [addToHistory]
  );

  const disconnect = useCallback(() => {
    intentionalDisconnectRef.current = true;
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    currentRoleRef.current = null;
    currentCodeRef.current = "";
    setConnectionStatus("disconnected");
    setPeerConnected(false);
    setCallActive(false);
    setCallerNumber("");
    setRoomCode("");
    setRole(null);
    setErrorMessage("");
  }, []);

  const startCall = useCallback(
    (number: string) => {
      setCallerNumber(number);
      setCallActive(true);
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({ type: "call_started", callerNumber: number })
        );
      }
    },
    []
  );

  const endCall = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "call_ended" }));
    }
    const duration = callDuration;
    if (callerNumber && duration > 0) {
      addToHistory({
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        callerNumber,
        startTime: Date.now() - duration * 1000,
        duration,
        role: role || "forwarder",
        roomCode,
      });
    }
    setCallActive(false);
    setCallerNumber("");
  }, [callDuration, callerNumber, role, roomCode, addToHistory]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const newVal = !prev;
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({ type: "mute_changed", muted: newVal })
        );
      }
      return newVal;
    });
  }, []);

  const value = useMemo(
    () => ({
      role,
      setRole,
      roomCode,
      setRoomCode,
      connectionStatus,
      peerConnected,
      callActive,
      callerNumber,
      callDuration,
      isMuted,
      toggleMute,
      volume,
      setVolume,
      connect,
      disconnect,
      startCall,
      endCall,
      callHistory,
      clearHistory,
      errorMessage,
    }),
    [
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
      connect,
      disconnect,
      startCall,
      endCall,
      callHistory,
      clearHistory,
      errorMessage,
    ]
  );

  return (
    <CallBridgeContext.Provider value={value}>
      {children}
    </CallBridgeContext.Provider>
  );
}

export function useCallBridge() {
  const ctx = useContext(CallBridgeContext);
  if (!ctx) throw new Error("useCallBridge must be used within CallBridgeProvider");
  return ctx;
}
