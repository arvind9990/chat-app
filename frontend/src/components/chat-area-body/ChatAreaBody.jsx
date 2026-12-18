import { useContext, useEffect, useRef } from "react";
import axios from "axios";
import "./ChatAreaBody.css";
import allChatContext from "../../context/allChatContext";
import loggedInUserContext from "../../context/loggedInUserContext";
import startChatContext from "../../context/startChatContext";

function ChatAreaBody({ socket }) {
  const { allChats, setAllChats } = useContext(allChatContext);
  const { loggedInUser } = useContext(loggedInUserContext);
  const { startChatUserData } = useContext(startChatContext);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [allChats]);

  useEffect(() => {
    if (!loggedInUser?._id || !startChatUserData?.id) return;
    axios.put(`${import.meta.env.VITE_BACKEND_URL}/api/chats/mark-seen/${loggedInUser._id}/${startChatUserData.id}`).catch(() => {});
    socket?.emit("messages-seen", { senderId: startChatUserData.id, receiverId: loggedInUser._id });
  }, [loggedInUser?._id, startChatUserData?.id, socket, allChats]);

  useEffect(() => {
    const handleReacted = (data) => setAllChats((messages) => messages.map((item) => item._id === data.message._id ? data.message : item));
    const handleDeleted = (data) => setAllChats((messages) => messages.map((item) => item._id === data.messageId ? { ...item, isDeleted: true, message: "" } : item));
    socket?.on("message-reacted", handleReacted);
    socket?.on("message-deleted", handleDeleted);
    return () => {
      socket?.off("message-reacted", handleReacted);
      socket?.off("message-deleted", handleDeleted);
    };
  }, [socket, setAllChats]);

  const deleteMessage = async (message) => {
    if (!message._id) return;
    const response = await axios.delete(`${import.meta.env.VITE_BACKEND_URL}/api/chats/delete-message/${message._id}`);
    if (response.data.ok) {
      setAllChats((messages) => messages.map((item) => item._id === message._id ? response.data.result : item));
      socket?.emit("message-deleted", { receiverId: startChatUserData.id, messageId: message._id });
    }
  };

  const reactToMessage = async (message, emoji) => {
    if (!message._id) return;
    const response = await axios.post(`${import.meta.env.VITE_BACKEND_URL}/api/chats/react/${message._id}`, { userId: loggedInUser._id, emoji });
    if (response.data.ok) {
      setAllChats((messages) => messages.map((item) => item._id === message._id ? response.data.result : item));
      socket?.emit("message-reacted", { receiverId: startChatUserData.id, message: response.data.result });
    }
  };

  if (!startChatUserData) return <div className="chat-area-body empty-state"><p>Select a user to start chatting</p></div>;

  return (
    <div className="chat-area-body">
      {allChats?.length ? allChats.map((message) => {
        const isSender = message.senderId === loggedInUser?._id;
        const messageClass = isSender ? "senderMessage" : "receiverMessage";
        if (message.isDeleted) return <div key={message._id} className={`message ${messageClass} deleted-message`}>🚫 This message was deleted</div>;

        return (
          <div key={message._id || `${message.senderId}-${message.createdAt}`} className={`message-wrap ${isSender ? "sent-wrap" : "received-wrap"}`}>
            <div className={`message ${messageClass}`}>
              {message.replyTo?.message && <div className="reply-preview"><strong>Reply</strong><span>{message.replyTo.type === "text" ? message.replyTo.message : `📎 ${message.replyTo.type}`}</span></div>}
              {message.type === "image" && <img className="chat-media-image" src={message.message} alt={message.fileName || "sent image"} />}
              {message.type === "video" && <video className="chat-media-video" src={message.message} controls />}
              {message.type === "audio" && <audio className="chat-media-audio" src={message.message} controls />}
              {message.type === "document" && <a className="chat-document" href={message.message} target="_blank" rel="noreferrer">📄 {message.fileName || "Document"}</a>}
              {(!message.type || message.type === "text") && <span>{message.message}</span>}
              <div className="message-meta">
                {message.createdAt && <span>{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>}
                {isSender && <span className={message.seen ? "seen-tick" : ""}>{message.seen ? "✓✓" : "✓"}</span>}
              </div>
            </div>
            {message.reactions?.length > 0 && <div className="reaction-row">{[...new Set(message.reactions.map((reaction) => reaction.emoji))].map((emoji) => <span key={emoji}>{emoji}</span>)}</div>}
            <div className="message-actions">
              <button type="button" title="Reply" onClick={() => window.dispatchEvent(new CustomEvent("chat-reply", { detail: message }))}>↩</button>
              <button type="button" title="React" onClick={() => reactToMessage(message, "❤️")}>❤️</button>
              {isSender && <button type="button" title="Delete" onClick={() => deleteMessage(message)}>🗑</button>}
            </div>
          </div>
        );
      }) : <div className="chat-area-body empty-state"><p>No messages yet!</p><p>Start a conversation!</p></div>}
      <div ref={bottomRef} />
    </div>
  );
}

export default ChatAreaBody;