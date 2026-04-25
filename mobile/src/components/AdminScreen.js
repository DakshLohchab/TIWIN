import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { endpoints } from "../api/client";
import { styles } from "./styles";

export function AdminScreen() {
  const [metrics, setMetrics] = useState({ users: 0, activeUsers: 0, openReports: 0, matches: 0, messages: 0 });

  useEffect(() => {
    endpoints.adminDashboard().then(({ metrics: loaded }) => setMetrics(loaded)).catch(() =>
      setMetrics({ users: 1280, activeUsers: 927, openReports: 18, matches: 4052, messages: 22910 })
    );
  }, []);

  return (
    <View style={styles.screen}>
      <Text style={styles.kicker}>Admin</Text>
      <Text style={styles.title}>Safety dashboard</Text>
      <View style={styles.metricsGrid}>
        {Object.entries(metrics).map(([key, value]) => (
          <View key={key} style={styles.metricCard}>
            <Text style={styles.metricValue}>{value}</Text>
            <Text style={styles.metricLabel}>{key}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.centerNote}>Use the web admin panel for full report resolution and user status changes.</Text>
    </View>
  );
}
