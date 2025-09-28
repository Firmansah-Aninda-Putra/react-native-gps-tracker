"use client"

import { useState } from "react"
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from "react-native"
import axios from "axios"
import { API_URL } from "../config"

const LoginScreen = ({ route, navigation }) => {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const isAdmin = route.params?.isAdmin || false

  const handleLogin = async () => {
    if (!username || !password) {
      Alert.alert("Error", "Please enter both username and password")
      return
    }

    try {
      const response = await axios.post(`${API_URL}/login`, {
        username,
        password,
        isAdmin,
      })

      const user = response.data

      if (user.isAdmin) {
        navigation.replace("Admin", { user })
      } else {
        navigation.navigate("Home", {
          screen: "Profile",
          params: { user },
        })
      }
    } catch (error) {
      Alert.alert("Login Failed", error.response?.data?.error || "Invalid credentials")
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{isAdmin ? "Admin Login" : "User Login"}</Text>

      <TextInput
        style={styles.input}
        placeholder="Username"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <TouchableOpacity style={styles.loginButton} onPress={handleLogin}>
        <Text style={styles.loginButtonText}>Login</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.switchButton} onPress={() => navigation.replace("Login", { isAdmin: !isAdmin })}>
        <Text style={styles.switchButtonText}>{isAdmin ? "Login as User instead" : "Login as Admin instead"}</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
    color: "#4CAF50",
  },
  input: {
    backgroundColor: "white",
    padding: 15,
    borderRadius: 5,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  loginButton: {
    backgroundColor: "#4CAF50",
    padding: 15,
    borderRadius: 5,
    alignItems: "center",
  },
  loginButtonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
  },
  switchButton: {
    marginTop: 20,
    alignItems: "center",
  },
  switchButtonText: {
    color: "#4CAF50",
    fontSize: 16,
  },
})

export default LoginScreen
