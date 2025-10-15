
import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

export default function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const localVideo = useRef(null);
  const remoteVideo = useRef(null);
  const pcRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    socketRef.current = io("http://localhost:5000", { transports: ["websocket"] });

    socketRef.current.on("connect", () => {
      console.log("✅ Connected to signaling server:", socketRef.current.id);
    });

    // Chat messages
    socketRef.current.on("chat", (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    // WebRTC signaling
    socketRef.current.on("offer", async (offer) => {
      console.log("📡 Received offer");
      if (!pcRef.current) initPeerConnection();

      await pcRef.current.setRemoteDescription(offer);
      const answer = await pcRef.current.createAnswer();
      await pcRef.current.setLocalDescription(answer);
      socketRef.current.emit("answer", answer);
    });

    socketRef.current.on("answer", async (answer) => {
      console.log("💬 Received answer");
      await pcRef.current.setRemoteDescription(answer);
    });

    socketRef.current.on("candidate", async (candidate) => {
      if (pcRef.current) {
        await pcRef.current.addIceCandidate(candidate);
      }
    });

    return () => {
      socketRef.current.disconnect();
    };
  }, []);

  const initPeerConnection = () => {
    pcRef.current = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });

    // Send ICE candidates to signaling server
    pcRef.current.onicecandidate = (e) => {
      if (e.candidate) socketRef.current.emit("candidate", e.candidate);
    };

    // When remote stream arrives
    pcRef.current.ontrack = (e) => {
      remoteVideo.current.srcObject = e.streams[0];
    };
  };

  const startCall = async () => {
    initPeerConnection();

    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    localVideo.current.srcObject = stream;
    stream.getTracks().forEach((track) => pcRef.current.addTrack(track, stream));

    const offer = await pcRef.current.createOffer();
    await pcRef.current.setLocalDescription(offer);
    socketRef.current.emit("offer", offer);
  };

  const sendMessage = () => {
    if (!input) return;
    socketRef.current.emit("chat", input);
    setMessages([...messages, { sender: "You", text: input }]);
    setInput("");
  };

  return (
    <div className="p-4">
      <h1>Video Chatroom (Socket.IO + WebRTC)</h1>

      <div className="grid grid-cols-2 gap-4 my-2">
        <video ref={localVideo} autoPlay muted playsInline className="w-full h-64 bg-black" />
        <video ref={remoteVideo} autoPlay playsInline className="w-full h-64 bg-black" />
      </div>

      <button
        onClick={startCall}
        className="mt-2 bg-blue-500 text-white px-4 py-2 rounded"
      >
        Start Call
      </button>

      <div className="mt-4">
        <h2>Chat</h2>
        <div className="border p-2 h-48 overflow-y-auto">
          {messages.map((m, i) => (
            <div key={i} className={m.sender === "You" ? "text-right" : ""}>
              <strong>{m.sender}:</strong> {m.text}
            </div>
          ))}
        </div>

        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="border p-2 w-3/4"
          placeholder="Type a message..."
        />
        <button
          onClick={sendMessage}
          className="bg-green-500 text-white px-3 py-2 ml-2 rounded"
        >
          Send
        </button>
      </div>
    </div>
  );
}
