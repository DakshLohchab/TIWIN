import { Dimensions, StyleSheet } from "react-native";

const { width } = Dimensions.get("window");
const cardWidth = Math.min(width - 32, 420);

export const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#101828"
  },
  authContainer: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20
  },
  logoBadge: {
    width: 58,
    height: 58,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ff5a3d",
    marginBottom: 16
  },
  heroTitle: {
    color: "#fff",
    fontSize: 48,
    fontWeight: "900"
  },
  heroCopy: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 16,
    lineHeight: 24,
    marginTop: 8,
    marginBottom: 24
  },
  segment: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 999,
    padding: 4,
    marginBottom: 14
  },
  segmentButton: {
    flex: 1,
    borderRadius: 999,
    paddingVertical: 10,
    alignItems: "center"
  },
  segmentActive: {
    backgroundColor: "#fff"
  },
  segmentText: {
    color: "rgba(255,255,255,0.72)",
    fontWeight: "800",
    textTransform: "capitalize"
  },
  segmentTextActive: {
    color: "#101828"
  },
  cardPanel: {
    backgroundColor: "#fff",
    borderRadius: 28,
    padding: 18
  },
  screen: {
    flex: 1,
    backgroundColor: "#f1f5f9",
    padding: 16
  },
  kicker: {
    color: "#e74327",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 2,
    textTransform: "uppercase",
    marginTop: 8
  },
  title: {
    color: "#101828",
    fontSize: 30,
    fontWeight: "900",
    marginBottom: 16
  },
  fieldGroup: {
    marginBottom: 14
  },
  label: {
    color: "#334155",
    fontWeight: "800",
    marginBottom: 7
  },
  input: {
    backgroundColor: "#f8fafc",
    borderColor: "#e2e8f0",
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "#101828"
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: 18,
    backgroundColor: "#ff5a3d",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 18
  },
  primaryButtonText: {
    color: "#fff",
    fontWeight: "900"
  },
  secondaryButton: {
    minHeight: 48,
    borderRadius: 18,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0"
  },
  secondaryButtonText: {
    color: "#101828",
    fontWeight: "900"
  },
  deck: {
    height: 540,
    alignItems: "center",
    justifyContent: "center"
  },
  profileCard: {
    width: cardWidth,
    height: 520,
    borderRadius: 34,
    overflow: "hidden",
    backgroundColor: "#cbd5e1"
  },
  profileImage: {
    width: "100%",
    height: "100%"
  },
  profileOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: 20,
    backgroundColor: "rgba(0,0,0,0.45)"
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  profileName: {
    color: "#fff",
    fontSize: 30,
    fontWeight: "900"
  },
  profileBio: {
    color: "rgba(255,255,255,0.82)",
    marginTop: 8,
    lineHeight: 20
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12
  },
  tag: {
    color: "#fff",
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    fontWeight: "700"
  },
  actions: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 20,
    marginTop: 8
  },
  roundAction: {
    width: 74,
    height: 74,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center"
  },
  darkAction: {
    backgroundColor: "#101828"
  },
  likeAction: {
    backgroundColor: "#ff5a3d"
  },
  emptyDeck: {
    width: cardWidth,
    height: 520,
    borderRadius: 34,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    alignItems: "center",
    justifyContent: "center",
    gap: 12
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: "#101828"
  },
  matchStrip: {
    maxHeight: 104,
    marginBottom: 12
  },
  matchBubble: {
    width: 88,
    alignItems: "center",
    padding: 8,
    borderRadius: 20,
    marginRight: 8
  },
  matchBubbleActive: {
    backgroundColor: "#ffe0d6"
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 999
  },
  matchName: {
    fontWeight: "800",
    color: "#101828",
    marginTop: 5
  },
  chatPanel: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 28,
    padding: 14
  },
  chatPanelCompact: {
    flex: 1,
    minHeight: 210,
    backgroundColor: "#fff",
    borderRadius: 28,
    padding: 14,
    marginVertical: 12
  },
  chatTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: "#101828",
    marginBottom: 12
  },
  messageRow: {
    alignItems: "flex-start",
    marginVertical: 5
  },
  messageRowMine: {
    alignItems: "flex-end"
  },
  messageBubble: {
    maxWidth: "82%",
    backgroundColor: "#f1f5f9",
    color: "#101828",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    overflow: "hidden"
  },
  messageBubbleMine: {
    backgroundColor: "#ff5a3d",
    color: "#fff"
  },
  composer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 10
  },
  composerInput: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    color: "#101828"
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: "#ff5a3d",
    alignItems: "center",
    justifyContent: "center"
  },
  videoBox: {
    height: 220,
    borderRadius: 30,
    backgroundColor: "#101828",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14
  },
  videoText: {
    color: "#fff",
    fontWeight: "900",
    marginTop: 8
  },
  centerNote: {
    textAlign: "center",
    color: "#64748b",
    fontWeight: "700",
    marginVertical: 14
  },
  controlRow: {
    flexDirection: "row",
    gap: 10,
    marginVertical: 12
  },
  profilePreview: {
    width: "100%",
    height: 360,
    borderRadius: 30,
    marginBottom: 16
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  metricCard: {
    width: "47%",
    borderRadius: 24,
    padding: 18,
    backgroundColor: "#fff"
  },
  metricValue: {
    fontSize: 28,
    fontWeight: "900",
    color: "#101828"
  },
  metricLabel: {
    color: "#64748b",
    marginTop: 4
  },
  tabBar: {
    position: "absolute",
    left: 10,
    right: 10,
    bottom: 10,
    flexDirection: "row",
    borderRadius: 28,
    padding: 7,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 8
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    borderRadius: 22,
    paddingVertical: 8
  },
  tabItemActive: {
    backgroundColor: "#fff1ed"
  },
  tabText: {
    color: "#64748b",
    fontSize: 10,
    fontWeight: "800",
    marginTop: 3
  },
  likeStamp: {
    position: "absolute",
    top: 45,
    left: 45,
    transform: [{ rotate: "-15deg" }],
    borderWidth: 4,
    borderColor: "#10b981",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 100
  },
  likeText: {
    color: "#10b981",
    fontSize: 32,
    fontWeight: "900"
  },
  nopeStamp: {
    position: "absolute",
    top: 45,
    right: 45,
    transform: [{ rotate: "15deg" }],
    borderWidth: 4,
    borderColor: "#f43f5e",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 100
  },
  nopeText: {
    color: "#f43f5e",
    fontSize: 32,
    fontWeight: "900"
  },
  detailToggle: {
    position: "absolute",
    right: 20,
    top: 20,
    backgroundColor: "rgba(0,0,0,0.3)",
    padding: 10,
    borderRadius: 999
  },
});
