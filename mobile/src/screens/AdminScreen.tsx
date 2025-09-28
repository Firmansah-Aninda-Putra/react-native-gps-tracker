"use client"

import { useState, useEffect } from "react"
import { View, Text, StyleSheet, Switch, FlatList, TouchableOpacity, Alert } from "react-native"
import axios from "axios"
import { API_URL } from "../config"

const AdminScreen = ({ route, navigation }) => {
  const [gpsActive, setGpsActive] = useState(false)
  const [ambulances, setAmbulances] = useState([])
  const user = route.params?.user

  useEffect(() => {
    if (!user || !user.isAdmin) {
      Alert.alert("Unauthorized", "You need to be an admin to access this page")
      navigation.replace("Home")
      return
    }

    fetchGpsStatus()
    fetchAmbulances()

    // Set up polling for ambulance positions
    const interval = setInterval(fetchAmbulances, 10000)

    return () => clearInterval(interval)
  }, [])

  const fetchGpsStatus = async () => {
    try {
      const response = await axios.get(`${API_URL}/settings/gps_active`)
      setGpsActive(response.data.value === "1")
    } catch (error) {
      console.error("Error fetching GPS status:", error)
    }
  }

  const fetchAmbulances = async () => {
    try {
      const response = await axios.get(`${API_URL}/ambulances`)
      setAmbulances(response.data)
    } catch (error) {
      console.error("Error fetching ambulances:", error)
    }
  }

  const toggleGps = async (value) => {
    try {
      await axios.post(`${API_URL}/toggle-gps`, { active: value })
      setGpsActive(value)
    } catch (error) {
      console.error("Error toggling GPS:", error)
      Alert.alert("Error", "Failed to toggle GPS status")
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Admin Dashboard</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>GPS Control</Text>
        <View style={styles.toggleContainer}>
          <Text style={styles.toggleLabel}>Activate GPS Tracking</Text>
          <Switch
            value={gpsActive}
            onValueChange={toggleGps}
            trackColor={{ false: "#767577", true: "#81b0ff" }}
            thumbColor={gpsActive ? "#4CAF50" : "#f4f3f4"}
          />
        </View>
        <Text style={styles.toggleDescription}>
          {gpsActive
            ? "GPS tracking is active. Ambulance positions are being shown on the map."
            : "GPS tracking is inactive. Ambulance positions are hidden."}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Ambulances</Text>
        {ambulances.length > 0 ? (
          <FlatList
            data={ambulances}
            keyExtractor={(item) => item.id.toString()}
            renderItem={({ item }) => (
              <View style={styles.ambulanceItem}>
                <Text style={styles.ambulanceId}>Ambulance {item.id}</Text>
                <Text>Lat: {item.lat}</Text>
                <Text>Lng: {item.lng}</Text>
                <Text>Last Updated: {new Date(item.updated_at).toLocaleString()}</Text>
              </View>
            )}
          />
        ) : (
          <Text style={styles.noDataText}>No ambulances available</Text>
        )}
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={() => navigation.replace("Home")}>
        <Text style={styles.logoutButtonText}>Back to Home</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    color: "#4CAF50",
  },
  section: {
    backgroundColor: "white",
    padding: 15,
    borderRadius: 5,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#4CAF50",
  },
  toggleContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  toggleLabel: {
    fontSize: 16,
  },
  toggleDescription: {
    fontSize: 14,
    color: "#666",
    fontStyle: "italic",
    marginTop: 5,
  },
  ambulanceItem: {
    backgroundColor: "#f9f9f9",
    padding: 10,
    borderRadius: 5,
    marginBottom: 10,
  },
  ambulanceId: {
    fontWeight: "bold",
    marginBottom: 5,
  },
  noDataText: {
    textAlign: "center",
    color: "#888",
    marginTop: 10,
  },
  logoutButton: {
    backgroundColor: "#4CAF50",
    padding: 15,
    borderRadius: 5,
    alignItems: "center",
    marginTop: 20,
  },
  logoutButtonText: {
    color: "white",
    fontWeight: "bold",
  },
})

export default AdminScreen
