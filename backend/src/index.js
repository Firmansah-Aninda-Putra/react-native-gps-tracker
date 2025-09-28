require("dotenv").config()
const express = require("express")
const cors = require("cors")
const http = require("http")
const socketIo = require("socket.io")
const db = require("./config/db.config")

const app = express()
const server = http.createServer(app)
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
})

app.use(cors())
app.use(express.json())

// Socket.io connection
io.on("connection", (socket) => {
  console.log("New client connected")

  socket.on("disconnect", () => {
    console.log("Client disconnected")
  })
})

// Routes
app.get("/ambulances", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM ambulances")
    res.json(rows)
  } catch (error) {
    console.error("Error fetching ambulances:", error)
    res.status(500).json({ error: "Failed to fetch ambulances" })
  }
})

app.post("/ambulances", async (req, res) => {
  const { ambulanceId, lat, lng } = req.body

  if (!ambulanceId || !lat || !lng) {
    return res.status(400).json({ error: "Missing required fields" })
  }

  try {
    await db.query(
      "INSERT INTO ambulances (id, lat, lng, updated_at) VALUES (?, ?, ?, NOW()) ON DUPLICATE KEY UPDATE lat = ?, lng = ?, updated_at = NOW()",
      [ambulanceId, lat, lng, lat, lng],
    )

    // Emit updated ambulance position to all connected clients
    io.emit("ambulance-update", { ambulanceId, lat, lng })

    res.status(201).json({ success: true })
  } catch (error) {
    console.error("Error updating ambulance position:", error)
    res.status(500).json({ error: "Failed to update ambulance position" })
  }
})

app.get("/comments", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM comments ORDER BY created_at DESC")
    res.json(rows)
  } catch (error) {
    console.error("Error fetching comments:", error)
    res.status(500).json({ error: "Failed to fetch comments" })
  }
})

app.post("/comments", async (req, res) => {
  const { userId, text } = req.body

  if (!userId || !text) {
    return res.status(400).json({ error: "Missing required fields" })
  }

  try {
    const [result] = await db.query("INSERT INTO comments (user_id, text, created_at) VALUES (?, ?, NOW())", [
      userId,
      text,
    ])

    const [newComment] = await db.query(
      "SELECT c.*, u.username FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = ?",
      [result.insertId],
    )

    // Emit new comment to all connected clients
    io.emit("new-comment", newComment[0])

    res.status(201).json(newComment[0])
  } catch (error) {
    console.error("Error creating comment:", error)
    res.status(500).json({ error: "Failed to create comment" })
  }
})

app.post("/login", async (req, res) => {
  const { username, password, isAdmin } = req.body

  try {
    const [users] = await db.query("SELECT * FROM users WHERE username = ? AND password = ? AND is_admin = ?", [
      username,
      password,
      isAdmin ? 1 : 0,
    ])

    if (users.length === 0) {
      return res.status(401).json({ error: "Invalid credentials" })
    }

    const user = users[0]
    res.json({
      id: user.id,
      username: user.username,
      isAdmin: user.is_admin === 1,
    })
  } catch (error) {
    console.error("Error during login:", error)
    res.status(500).json({ error: "Login failed" })
  }
})

app.post("/toggle-gps", async (req, res) => {
  const { active } = req.body

  try {
    await db.query('UPDATE settings SET value = ? WHERE name = "gps_active"', [active ? "1" : "0"])

    // Notify all clients about GPS status change
    io.emit("gps-status", { active })

    res.json({ success: true })
  } catch (error) {
    console.error("Error toggling GPS:", error)
    res.status(500).json({ error: "Failed to toggle GPS" })
  }
})

const PORT = process.env.PORT || 3000
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
