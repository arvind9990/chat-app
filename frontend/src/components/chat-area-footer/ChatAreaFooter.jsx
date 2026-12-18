import { useRef, useContext, useEffect, useState } from "react";
import "./ChatAreaFooter.css";
import axios from "axios";
import { toast } from "react-toastify";
import allChatContext from "../../context/allChatContext";
import loggedInUserContext from "../../context/loggedInUserContext";
import startChatContext from "../../context/startChatContext";
import EmojiPicker from "emoji-picker-react";

function ChatAreaFooter({ socket }) {
  const messageRef = useRef(null);
  const mediaRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const [showEmoji, setShowEmoji] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const { loggedInUser } = useContext(loggedInUserContext);
  const { startChatUserData } = useContext(startChatContext);
  const { setAllChats } = useContext(allChatContext);

  useEffect(() => {
    const handleReceived = (data) => setAllChats((messages) => (messages ? [...messages, data] : [data]));
    const handleReply = (event) => setReplyTo(event.detail);
    socket?.on("received-message", handleReceived);
    window.addEventListener("chat-reply", handleReply);
    return () => {
      socket?.off("received-message", handleReceived);
      window.removeEventListener("chat-reply", handleReply);
    };
  }, [socket, setAllChats]);

  const sendMessage = () => {
    const value = messageRef.current?.value.trim();
    if (!value) return toast.error("Please Enter the Message", { autoClose: 1500 });

    axios
      .post(`${import.meta.env.VITE_BACKEND_URL}/api/chats/new-message`, {
        userIds: [loggedInUser._id, startChatUserData.id],
        message: value,
        senderId: loggedInUser._id,
        type: "text",
        replyTo: replyTo ? { _id: replyTo._id, senderId: replyTo.senderId, message: replyTo.message, type: replyTo.type } : undefined,
      })
      .then((res) => {
        if (!res.data.ok) throw Error(res.data.error);
        socket?.emit("send-message", res.data.result);
        socket?.emit("typing", { from: loggedInUser._id, to: startChatUserData.id, typing: false });
        setAllChats((messages) => (messages ? [...messages, res.data.result] : [res.data.result]));
        messageRef.current.value = "";
        setReplyTo(null);
        setShowEmoji(false);
      })
      .catch((error) => toast.error(error.message, { autoClose: 1500 }));
  };

  const sendFile = async (file) => {
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) return toast.error("File should be less than 25MB", { autoClose: 2000 });

    const formData = new FormData();
    formData.append("file", file);
    formData.append("userId1", loggedInUser._id);
    formData.append("userId2", startChatUserData.id);
    formData.append("senderId", loggedInUser._id);

    try {
      const res = await axios.post(`${import.meta.env.VITE_BACKEND_URL}/api/chats/send-media`, formData, { headers: { "Content-Type": "multipart/form-data" } });
      if (!res.data.ok) throw Error(res.data.error);
      socket?.emit("send-message", res.data.result);
      setAllChats((messages) => (messages ? [...messages, res.data.result] : [res.data.result]));
      toast.success("Sent successfully", { autoClose: 1000 });
    } catch (error) {
      toast.error(error.message || "Upload failed", { autoClose: 1500 });
    }
  };

  const toggleRecording = async () => {
    if (isRecording) {
      recorderRef.current?.stop();
      setIsRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast.error("Voice recording is not supported");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => event.data.size && chunksRef.current.push(event.data);
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        sendFile(new File([blob], `voice-${Date.now()}.webm`, { type: blob.type }));
      };
      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      toast.error("Microphone permission denied");
    }
  };

  const handleTyping = (event) => {
    socket?.emit("typing", { from: loggedInUser._id, to: startChatUserData.id, typing: event.target.value.length > 0 });
  };

  return (
    <div className="chat-area-footer">
      {replyTo && (
        <div className="reply-composer">
          <span>Replying to: {replyTo.type === "text" ? replyTo.message : `📎 ${replyTo.type}`}</span>
          <button type="button" onClick={() => setReplyTo(null)}>
            ×
          </button>
        </div>
      )}
      <div className="emoji">
        <EmojiPicker
          onEmojiClick={(event) => {
            messageRef.current.value += event.emoji;
          }}
          open={showEmoji}
          width={800}
          style={{ borderRadius: "12px", boxShadow: "0 8px 24px rgba(0,0,0,0.6)", padding: "8px", margin: "auto" }}
        />
      </div>
      <input
        ref={messageRef}
        type="text"
        placeholder="Enter message"
        onChange={handleTyping}
        onKeyDown={(event) => {
          if (event.key === "Enter") sendMessage();
        }}
      />
      <input
        type="file"
        accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip"
        ref={mediaRef}
        style={{ display: "none" }}
        onChange={(event) => {
          sendFile(event.target.files[0]);
          event.target.value = "";
        }}
      />
      <div className="chat-area-footer-icons">
        <i className="bi bi-paperclip" title="Send media or document" onClick={() => mediaRef.current.click()}></i>
        <i className={`bi ${isRecording ? "bi-stop-circle-fill recording" : "bi-mic-fill"}`} title="Voice message" onClick={toggleRecording}></i>
        <i className="bi bi-emoji-heart-eyes-fill" onClick={() => setShowEmoji(!showEmoji)}></i>
        <i className="bi bi-send-check" onClick={sendMessage}></i>
      </div>
    </div>
  );
}

export default ChatAreaFooter;