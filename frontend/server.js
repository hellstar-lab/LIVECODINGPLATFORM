// yeh server.js hai — yeh Node.js + Socket.io ka simple backend server hai
// isko chalane se saare users ek dusre se connect ho sakte hain real-time mein

const http = require("http"); // Node.js ka built-in http module — server banane ke liye
const { Server } = require("socket.io"); // socket.io ka Server class import kiya

// simple HTTP server banaya — socket.io iske upar chal*ega
const httpServer = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*"); // CORS allow kiya — frontend se connection ke liye
  res.end("Live Coding Platform Server chal raha hai! 🚀"); // basic response
});

// Socket.io server banaya — HTTP server ke saath
const io = new Server(httpServer, {
  cors: {
    origin: "http://localhost:3000", // frontend ka address — yahan se connections aayenge
    methods: ["GET", "POST"], // allowed HTTP methods
  },
});

// rooms ka data store karne ke liye — Map use kiya (key: roomId, value: participants)
const rooms = new Map(); // Map hai — Object se better hai dynamic keys ke liye

// jab koi user connect kare
io.on("connection", (socket) => {
  console.log("Naya user connected! Socket ID:", socket.id); // confirm karo
  // socket.id — har connected user ka unique ID hota hai

  // --- JOIN ROOM ---
  // jab user koi room join kare
  socket.on("join-room", ({ roomId }) => {
    // roomId se room dhundho ya banao
    if (!rooms.has(roomId)) { // agar room exist nahi karta
      rooms.set(roomId, []); // naya empty room banao
    }

    const participant = { // participant ka data
      id: socket.id, // socket ID unique hai har user ka
      name: socket.handshake.auth.name || `User_${socket.id.slice(0, 4)}`, // naam auth se ya auto-generate
      isHost: rooms.get(roomId).length === 0, // pehla person host hoga
      color: `#${Math.floor(Math.random() * 16777215).toString(16).padStart(6, "0")}`, // random color
    };

    rooms.get(roomId).push(participant); // participant ko room mein add karo
    socket.join(roomId); // socket.io ke room mein join karo — broadcast ke liye
    socket.roomId = roomId; // socket pe roomId save karo — disconnect pe kaam aayega
    socket.participantData = participant; // participant data bhi save karo

    // is user ko poori participants list bhejo
    socket.emit("room-participants", rooms.get(roomId));

    // baaki sab ko batao ki naya user aaya
    socket.to(roomId).emit("user-joined", participant); // socket.to = baaki sab ko bhejo, khud ko nahi

    console.log(`${participant.name} ne room ${roomId} join kiya`); // server log
  });

  // --- CODE UPDATE ---
  // jab koi code change kare
  socket.on("code-update", ({ code }) => {
    if (socket.roomId) { // agar room mein hain
      socket.to(socket.roomId).emit("code-update", { code }); // baaki sab ko updated code bhejo
      // socket.to = sender ko CHHODKAR baaki sab ko bhejo
    }
  });

  // --- CHAT MESSAGE ---
  // jab koi chat message bheje
  socket.on("chat-message", (message) => {
    if (socket.roomId) { // agar room mein hain
      io.to(socket.roomId).emit("chat-message", message); // SABKO bhejo including sender
      // io.to = room ke SABHI logon ko bhejo
    }
  });

  // --- RUN CODE ---
  // jab code run karne ki request aaye
  socket.on("run-code", ({ code, language }) => {
    console.log(`Code run karne ki request: ${language}`); // log karo

    // MOCK execution — real mein yahan Judge0 API ya Docker use karo
    setTimeout(() => { // 1 second baad result bhejo — simulate karte hain
      const result = {
        output: `[${language.toUpperCase()}] Code execute hua!\n> ${code.split("\n")[0]}...`, // mock output
        executionTime: Math.floor(Math.random() * 500) + 100, // random time
      };
      if (socket.roomId) {
        io.to(socket.roomId).emit("execution-result", result); // result room mein sab ko bhejo
      }
    }, 1000); // 1 second delay
  });

  // --- DISCONNECT ---
  // jab user disconnect ho jaye
  socket.on("disconnect", () => {
    if (socket.roomId && rooms.has(socket.roomId)) { // agar room mein tha
      const room = rooms.get(socket.roomId); // room ka data lao
      const updatedRoom = room.filter((p) => p.id !== socket.id); // is user ko hatao
      rooms.set(socket.roomId, updatedRoom); // updated list save karo

      if (updatedRoom.length === 0) { // agar room khaali ho gaya
        rooms.delete(socket.roomId); // room delete kar do
      } else {
        // baaki sab ko batao ki user chala gaya
        socket.to(socket.roomId).emit("user-left", {
          id: socket.id, // kis user ka id
          name: socket.participantData?.name || "Unknown", // user ka naam
        });
      }
      console.log(`User ${socket.id} disconnect hua`); // log
    }
  });
});

// server port 5000 pe chalao
const PORT = 5000; // port number — frontend mein bhi yahi set kiya tha
httpServer.listen(PORT, () => {
  console.log(`🚀 Server chal raha hai port ${PORT} pe!`); // server start confirm
  console.log(`Frontend connect kare: http://localhost:3000`); // info
});
