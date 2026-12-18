const mongoose = require("mongoose");

const ReactionSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    emoji: { type: String, required: true },
  },
  { _id: false }
);

const ChatSchema = new mongoose.Schema(
  {
    userIds: [{ type: String, required: true }],
    message: { type: String, default: "" },
    senderId: { type: String },
    type: { type: String, default: "text" },
    fileName: { type: String, default: "" },
    mimeType: { type: String, default: "" },
    replyTo: {
      _id: String,
      senderId: String,
      message: String,
      type: String,
    },
    reactions: [ReactionSchema],
    isDeleted: { type: Boolean, default: false },
    delivered: { type: Boolean, default: true },
    seen: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const Chat = mongoose.model("chat", ChatSchema);

module.exports = Chat;