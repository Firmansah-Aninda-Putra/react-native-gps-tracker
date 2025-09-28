// Import Leaflet
import L from "leaflet"

// Import Socket.io
import io from "socket.io-client"

// API URL
const API_URL = "http://localhost:3000"

// DOM Elements
const mapElement = document.getElementById("map")
const commentsList = document.getElementById("comments-list")
const commentInput = document.getElementById("comment-input")
const submitCommentBtn = document.getElementById("submit-comment")

// State
let user = null
let ambulances = []
let gpsActive = false

// Initialize map
const map = L.map(mapElement).setView([-7.6298, 111.5239], 13)
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map)

// Markers layer group
const markersLayer = L.layerGroup().addTo(map)

// Connect to Socket.io
const socket = io(API_URL)

socket.on("connect", () => {
  console.log("Connected to server")
})

socket.on("ambulance-update", (data) => {
  updateAmbulancePosition(data)
})

socket.on("new-comment", (data) => {
  addComment(data)
})

socket.on("gps-status", (data) => {
  gpsActive = data.active
  updateAmbulanceMarkers()
})

// Fetch initial data
async function fetchInitialData() {
  try {
    // Fetch ambulances
    const ambulancesResponse = await fetch(`${API_URL}/ambulances`)
    ambulances = await ambulancesResponse.json()

    // Fetch comments
    const commentsResponse = await fetch(`${API_URL}/comments`)
    const comments = await commentsResponse.json()

    // Render comments
    commentsList.innerHTML = ""
    comments.forEach((comment) => addComment(comment))

    // Update map markers
    updateAmbulanceMarkers()
  } catch (error) {
    console.error("Error fetching initial data:", error)
  }
}

// Update ambulance position
function updateAmbulancePosition(data) {
  const index = ambulances.findIndex((a) => a.id === data.ambulanceId)

  if (index >= 0) {
    ambulances[index] = { ...ambulances[index], lat: data.lat, lng: data.lng }
  } else {
    ambulances.push({ id: data.ambulanceId, lat: data.lat, lng: data.lng })
  }

  updateAmbulanceMarkers()
}

// Update ambulance markers on map
function updateAmbulanceMarkers() {
  markersLayer.clearLayers()

  if (gpsActive) {
    ambulances.forEach((ambulance) => {
      const marker = L.marker([ambulance.lat, ambulance.lng]).bindPopup(`Ambulance ${ambulance.id}`)
      markersLayer.addLayer(marker)
    })
  }
}

// Add comment to the list
function addComment(comment) {
  const commentElement = document.createElement("div")
  commentElement.className = "comment-item"

  const usernameElement = document.createElement("div")
  usernameElement.className = "comment-username"
  usernameElement.textContent = comment.username

  const textElement = document.createElement("div")
  textElement.className = "comment-text"
  textElement.textContent = comment.text

  commentElement.appendChild(usernameElement)
  commentElement.appendChild(textElement)

  commentsList.prepend(commentElement)
}

// Handle comment submission
async function submitComment() {
  const text = commentInput.value.trim()

  if (!text) return

  if (!user) {
    showLoginModal()
    return
  }

  try {
    const response = await fetch(`${API_URL}/comments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userId: user.id,
        text,
      }),
    })

    if (response.ok) {
      commentInput.value = ""
    }
  } catch (error) {
    console.error("Error submitting comment:", error)
  }
}

// Show login modal
function showLoginModal() {
  const modal = document.createElement("div")
  modal.className = "login-modal active"

  const form = document.createElement("div")
  form.className = "login-form"

  form.innerHTML = `
    <h2>Login</h2>
    <input type="text" id="username" placeholder="Username">
    <input type="password" id="password" placeholder="Password">
    <button id="login-user-btn">Login as User</button>
    <button id="login-admin-btn">Login as Admin</button>
  `

  modal.appendChild(form)
  document.body.appendChild(modal)

  // Close modal when clicking outside
  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      document.body.removeChild(modal)
    }
  })

  // Login as user
  document.getElementById("login-user-btn").addEventListener("click", () => {
    login(false, modal)
  })

  // Login as admin
  document.getElementById("login-admin-btn").addEventListener("click", () => {
    login(true, modal)
  })
}

// Login function
async function login(isAdmin, modal) {
  const username = document.getElementById("username").value
  const password = document.getElementById("password").value

  if (!username || !password) {
    alert("Please enter both username and password")
    return
  }

  try {
    const response = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username,
        password,
        isAdmin,
      }),
    })

    if (response.ok) {
      user = await response.json()
      document.body.removeChild(modal)

      if (user.isAdmin) {
        window.location.href = "admin.html"
      }
    } else {
      alert("Invalid credentials")
    }
  } catch (error) {
    console.error("Error during login:", error)
    alert("Login failed")
  }
}

// Event listeners
submitCommentBtn.addEventListener("click", submitComment)

commentInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    submitComment()
  }
})

// Initialize
fetchInitialData()
