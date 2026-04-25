import { useState } from "react";
import { Alert, Pressable, SafeAreaView, ScrollView, Text, TextInput, View } from "react-native";
import { Heart, Mail, Phone } from "lucide-react-native";
import { endpoints, setToken } from "../api/client";
import { styles } from "./styles";

export function AuthScreen({ onAuthed }) {
  const [mode, setMode] = useState("signup");
  const [phoneStep, setPhoneStep] = useState("start");
  const [form, setForm] = useState({
    name: "Demo Member",
    email: "demo@example.com",
    password: "Password123",
    birthDate: "2000-01-01",
    phone: "+15550101010",
    otp: "123456"
  });

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function applyAuth(response) {
    await setToken(response.token);
    onAuthed(response.user);
  }

  async function preview() {
    await setToken("preview-token");
    onAuthed({
      _id: "preview-user",
      name: "Preview Member",
      role: "admin",
      birthDate: "2000-01-01T00:00:00.000Z",
      interests: ["music", "travel", "food"],
      verification: { status: "verified", score: 1 },
      photos: [{ url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=80" }]
    });
  }

  async function emailAuth() {
    try {
      if (mode === "signup") {
        await applyAuth(
          await endpoints.signup({
            name: form.name,
            email: form.email,
            password: form.password,
            birthDate: form.birthDate,
            interests: ["music", "travel", "food"]
          })
        );
      } else {
        await applyAuth(await endpoints.login({ email: form.email, password: form.password }));
      }
    } catch (error) {
      Alert.alert("Authentication", error.message);
    }
  }

  async function phoneAuth() {
    try {
      if (phoneStep === "start") {
        await endpoints.phoneStart(form.phone);
        setPhoneStep("verify");
      } else {
        await applyAuth(await endpoints.phoneVerify({ phone: form.phone, otp: form.otp }));
      }
    } catch (error) {
      Alert.alert("Phone login", error.message);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.authContainer}>
        <View style={styles.logoBadge}>
          <Heart color="#fff" fill="#fff" size={28} />
        </View>
        <Text style={styles.heroTitle}>SparkLink</Text>
        <Text style={styles.heroCopy}>Swipe, match, chat anonymously, and reveal identity only by mutual consent.</Text>

        <View style={styles.segment}>
          {["signup", "login", "phone"].map((item) => (
            <Pressable key={item} style={[styles.segmentButton, mode === item && styles.segmentActive]} onPress={() => setMode(item)}>
              <Text style={[styles.segmentText, mode === item && styles.segmentTextActive]}>{item}</Text>
            </Pressable>
          ))}
        </View>

        {mode !== "phone" ? (
          <View style={styles.cardPanel}>
            {mode === "signup" && <Field label="Name" value={form.name} onChangeText={(value) => update("name", value)} />}
            <Field label="Email" value={form.email} onChangeText={(value) => update("email", value)} />
            <Field label="Password" secureTextEntry value={form.password} onChangeText={(value) => update("password", value)} />
            {mode === "signup" && <Field label="Birth date" value={form.birthDate} onChangeText={(value) => update("birthDate", value)} />}
            <Pressable style={styles.primaryButton} onPress={emailAuth}>
              <Mail color="#fff" size={18} />
              <Text style={styles.primaryButtonText}>{mode === "signup" ? "Create account" : "Log in"}</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.cardPanel}>
            <Field label="Phone" value={form.phone} onChangeText={(value) => update("phone", value)} />
            {phoneStep === "verify" && <Field label="OTP" value={form.otp} onChangeText={(value) => update("otp", value)} />}
            <Pressable style={styles.primaryButton} onPress={phoneAuth}>
              <Phone color="#fff" size={18} />
              <Text style={styles.primaryButtonText}>{phoneStep === "start" ? "Send OTP" : "Verify OTP"}</Text>
            </Pressable>
          </View>
        )}
        <Pressable style={[styles.secondaryButton, { marginTop: 14 }]} onPress={preview}>
          <Text style={styles.secondaryButtonText}>Preview app locally</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({ label, ...props }) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <TextInput style={styles.input} placeholderTextColor="#94a3b8" {...props} />
    </View>
  );
}
