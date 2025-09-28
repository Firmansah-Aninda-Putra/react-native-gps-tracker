"use client"

import { useState, useEffect, useRef } from "react"
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  Image,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from "react-native"
import MapView, { Marker } from "react-native-maps"
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs"
import Icon from "react-native-vector-icons/MaterialIcons"
import axios from "axios"
import io from "socket.io-client"

import { API_URL } from "../config"

const Tab = createBottomTabNavigator()

// Main map component
const MapScreen = ({ navigation }) => {
  const [ambulances, setAmbulances] = useState([])
  const [comments, setComments] = useState([])
  const [commentText, setCommentText] = useState("")
  const [user, setUser] = useState(null)
  const [gpsActive, setGpsActive] = useState(false)
  const socketRef = useRef(null)

  useEffect(() => {
    // Fetch ambulances
    fetchAmbulances()

    // Fetch comments
    fetchComments()

    // Connect to socket
    socketRef.current = io(API_URL)

    socketRef.current.on("ambulance-update", (data) => {
      setAmbulances((prev) => {
        const index = prev.findIndex((a) => a.id === data.ambulanceId)
        if (index >= 0) {
          const newAmbulances = [...prev]
          newAmbulances[index] = { ...newAmbulances[index], lat: data.lat, lng: data.lng }
          return newAmbulances
        } else {
          return [...prev, { id: data.ambulanceId, lat: data.lat, lng: data.lng }]
        }
      })
    })

    socketRef.current.on("new-comment", (data) => {
      setComments((prev) => [data, ...prev])
    })

    socketRef.current.on("gps-status", (data) => {
      setGpsActive(data.active)
    })

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect()
      }
    }
  }, [])

  const fetchAmbulances = async () => {
    try {
      const response = await axios.get(`${API_URL}/ambulances`)
      setAmbulances(response.data)
    } catch (error) {
      console.error("Error fetching ambulances:", error)
    }
  }

  const fetchComments = async () => {
    try {
      const response = await axios.get(`${API_URL}/comments`)
      setComments(response.data)
    } catch (error) {
      console.error("Error fetching comments:", error)
    }
  }

  const handleCommentSubmit = async () => {
    if (!commentText.trim()) return

    if (!user) {
      navigation.navigate("Login", { isAdmin: false })
      return
    }

    try {
      await axios.post(`${API_URL}/comments`, {
        userId: user.id,
        text: commentText,
      })
      setCommentText("")
    } catch (error) {
      console.error("Error posting comment:", error)
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={100}
    >
      <View style={styles.mapContainer}>
        <MapView
          style={styles.map}
          initialRegion={{
            latitude: -7.6298, // Madiun city coordinates
            longitude: 111.5239,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          }}
        >
          {gpsActive &&
            ambulances.map((ambulance) => (
              <Marker
                key={ambulance.id}
                coordinate={{ latitude: ambulance.lat, longitude: ambulance.lng }}
                title={`Ambulance ${ambulance.id}`}
              />
            ))}
        </MapView>
      </View>

      <View style={styles.sidebarContainer}>
        <Text style={styles.sidebarTitle}>Comments</Text>
        <FlatList
          data={comments}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <View style={styles.commentItem}>
              <Text style={styles.commentUsername}>{item.username}</Text>
              <Text style={styles.commentText}>{item.text}</Text>
            </View>
          )}
        />
        <View style={styles.commentInputContainer}>
          <TextInput
            style={styles.commentInput}
            placeholder="Add a comment..."
            value={commentText}
            onChangeText={setCommentText}
            onSubmitEditing={handleCommentSubmit}
          />
        </View>
      </View>

      <View style={styles.footer}>
        <Image source={require("../assets/kota-madiun.jpeg")} style={styles.footerImage} />
        <Image source={require("../assets/madiun-siaga112.jpg")} style={styles.footerImage} />
      </View>
    </KeyboardAvoidingView>
  )
}

// Profile screen
const ProfileScreen = ({ navigation, route }) => {
  const [user, setUser] = useState(null)

  useEffect(() => {
    if (route.params?.user) {
      setUser(route.params.user)
    }
  }, [route.params])

  return (
    <View style={styles.profileContainer}>
      {user ? (
        <>
          <Text style={styles.profileTitle}>Welcome, {user.username}!</Text>
          <TouchableOpacity style={styles.logoutButton} onPress={() => setUser(null)}>
            <Text style={styles.logoutButtonText}>Logout</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <Text style={styles.profileTitle}>You are not logged in</Text>
          <View style={styles.loginOptions}>
            <TouchableOpacity
              style={styles.loginButton}
              onPress={() => navigation.navigate("Login", { isAdmin: false })}
            >
              <Text style={styles.loginButtonText}>Login as User</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.loginButton}
              onPress={() => navigation.navigate("Login", { isAdmin: true })}
            >
              <Text style={styles.loginButtonText}>Login as Admin</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  )
}

// Comments screen
const CommentsScreen = ({ navigation }) => {
  const [comments, setComments] = useState([])
  const [user, setUser] = useState(null)

  useEffect(() => {
    fetchComments()
  }, [])

  const fetchComments = async () => {
    try {
      const response = await axios.get(`${API_URL}/comments`)
      setComments(response.data)
    } catch (error) {
      console.error("Error fetching comments:", error)
    }
  }

  return (
    <View style={styles.commentsScreenContainer}>
      <Text style={styles.commentsTitle}>All Comments</Text>
      {comments.length > 0 ? (
        <FlatList
          data={comments}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <View style={styles.commentFullItem}>
              <Text style={styles.commentUsername}>{item.username}</Text>
              <Text style={styles.commentText}>{item.text}</Text>
              <Text style={styles.commentDate}>{new Date(item.created_at).toLocaleString()}</Text>
            </View>
          )}
        />
      ) : (
        <Text style={styles.noCommentsText}>No comments yet</Text>
      )}
    </View>
  )
}

// Main home screen with bottom tabs
const HomeScreen = ({ navigation }) => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName

          if (route.name === "Map") {
            iconName = "map"
          } else if (route.name === "Comments") {
            iconName = "comment"
          } else if (route.name === "Profile") {
            iconName = "person"
          }

          return <Icon name={iconName} size={size} color={color} />
        },
        tabBarActiveTintColor: "#4CAF50",
        tabBarInactiveTintColor: "gray",
      })}
    >
      <Tab.Screen name="Map" component={MapScreen} options={{ headerShown: false }} />
      <Tab.Screen name="Comments" component={CommentsScreen} options={{ headerShown: false }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ headerShown: false }} />
    </Tab.Navigator>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: "row",
  },
  mapContainer: {
    flex: 3, // 75% of the screen
  },
  map: {
    flex: 1,
  },
  sidebarContainer: {
    flex: 1, // 25% of the screen
    backgroundColor: "#f5f5f5",
    padding: 10,
  },
  sidebarTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#4CAF50",
  },
  commentItem: {
    backgroundColor: "white",
    padding: 10,
    marginBottom: 5,
    borderRadius: 5,
  },
  commentUsername: {
    fontWeight: "bold",
    color: "#4CAF50",
  },
  commentText: {
    marginTop: 5,
  },
  commentInputContainer: {
    marginTop: 10,
  },
  commentInput: {
    backgroundColor: "white",
    padding: 10,
    borderRadius: 5,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
    backgroundColor: "white",
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
  },
  footerImage: {
    width: 120,
    height: 50,
    resizeMode: "contain",
  },
  profileContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  profileTitle: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20,
    color: "#4CAF50",
  },
  loginOptions: {
    width: "100%",
  },
  loginButton: {
    backgroundColor: "#4CAF50",
    padding: 15,
    borderRadius: 5,
    marginBottom: 10,
    alignItems: "center",
  },
  loginButtonText: {
    color: "white",
    fontWeight: "bold",
  },
  logoutButton: {
    backgroundColor: "#f44336",
    padding: 15,
    borderRadius: 5,
    marginTop: 20,
    alignItems: "center",
    width: "80%",
  },
  logoutButtonText: {
    color: "white",
    fontWeight: "bold",
  },
  commentsScreenContainer: {
    flex: 1,
    padding: 15,
  },
  commentsTitle: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#4CAF50",
  },
  commentFullItem: {
    backgroundColor: "white",
    padding: 15,
    marginBottom: 10,
    borderRadius: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1,
    elevation: 2,
  },
  commentDate: {
    fontSize: 12,
    color: "#888",
    marginTop: 5,
    textAlign: "right",
  },
  noCommentsText: {
    textAlign: "center",
    marginTop: 50,
    color: "#888",
  },
})

export default HomeScreen
