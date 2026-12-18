const Chat = require("../model/chatModel.js");
const cloudinary = require("../routes/cloudinary");
const streamifier = require("streamifier");

function createNewMessage(req, res) {
  const message = new Chat(req.body);
  message
    .save()
    .then((resp) => res.send({ ok: true, result: resp }))
    .catch((error) => {
      console.log(error);
      res.send({ ok: false, error: "Failed to Send Message" });
    });
}

function getAllMessage(req, res) {
  const ids = req.params;
  Chat.find({ userIds: { $all: [ids.userId1, ids.userId2] } })
    .sort({ createdAt: 1 })
    .then((resp) => {
      res.json({ ok: true, result: resp });
    })
    .catch((error) => res.json({ ok: false, error: error.message }));
}

function sendMedia(req, res) {
  try {
    if (!req.file) return res.status(400).json({ ok: false, error: "No file selected" });

    const stream = cloudinary.uploader.upload_stream(
      { folder: "chat_media", resource_type: "auto" },
      async (error, result) => {
        if (error) return res.status(500).json({ ok: false, error: error.message });

        const mime = req.file.mimetype || "";
        let type = "document";
        if (mime.startsWith("image/")) type = "image";
        else if (mime.startsWith("video/")) type = "video";
        else if (mime.startsWith("audio/")) type = "audio";

        const message = new Chat({
          userIds: [req.body.userId1, req.body.userId2],
          message: result.secure_url,
          type,
          fileName: req.file.originalname,
          mimeType: mime,
          senderId: req.body.senderId,
        });
        await message.save();
        res.json({ ok: true, result: message });
      }
    );
    streamifier.createReadStream(req.file.buffer).pipe(stream);
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
}

function deleteMessage(req, res) {
  const { messageId } = req.params;
  Chat.findByIdAndUpdate(messageId, { isDeleted: true, message: "" }, { new: true })
    .then((updatedMessage) => {
      if (!updatedMessage) return res.json({ ok: false, error: "Message not found" });
      res.json({ ok: true, result: updatedMessage });
    })
    .catch((error) => res.json({ ok: false, error: "Failed to delete message" }));
}

function markMessagesSeen(req, res) {
  const { userId1, userId2 } = req.params;
  Chat.updateMany(
    { userIds: { $all: [userId1, userId2] }, senderId: userId2, seen: false },
    { seen: true }
  )
    .then(() => res.json({ ok: true }))
    .catch((error) => res.json({ ok: false, error: error.message }));
}

async function reactToMessage(req, res) {
  try {
    const { messageId } = req.params;
    const { userId, emoji } = req.body;
    const message = await Chat.findById(messageId);
    if (!message) return res.status(404).json({ ok: false, error: "Message not found" });

    const existing = message.reactions.findIndex((reaction) => reaction.userId === userId);
    if (!emoji || (existing >= 0 && message.reactions[existing].emoji === emoji)) {
      message.reactions = message.reactions.filter((reaction) => reaction.userId !== userId);
    } else if (existing >= 0) {
      message.reactions[existing].emoji = emoji;
    } else {
      message.reactions.push({ userId, emoji });
    }

    await message.save();
    res.json({ ok: true, result: message });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
}

module.exports = {
  createNewMessage,
  getAllMessage,
  sendMedia,
  deleteMessage,
  markMessagesSeen,
  reactToMessage,
};