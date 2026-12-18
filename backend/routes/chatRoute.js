const { Router } = require("express");
const {
  createNewMessage,
  getAllMessage,
  sendMedia,
  deleteMessage,
  markMessagesSeen,
  reactToMessage,
} = require("../controller/chatController");
const multer = require("multer");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

const route = Router();

route.post("/new-message", createNewMessage);
route.get("/get-all-messages/:userId1/:userId2", getAllMessage);
route.post("/send-media", upload.single("file"), sendMedia);
route.post("/send-image", upload.single("image"), (req, res, next) => {
  req.file.originalname = req.file.originalname || "image";
  req.file = { ...req.file, mimetype: req.file.mimetype || "image/jpeg" };
  sendMedia(req, res, next);
});
route.delete("/delete-message/:messageId", deleteMessage);
route.put("/mark-seen/:userId1/:userId2", markMessagesSeen);
route.post("/react/:messageId", reactToMessage);

module.exports = route;