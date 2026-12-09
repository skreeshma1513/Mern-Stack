const express = require("express");
const protect = require("../middleware/authMiddleware");
const { getContacts, getConversation } = require("../controllers/messageController");

const router = express.Router();

router.use(protect);
router.get("/contacts", getContacts);
router.get("/:userId", getConversation);

module.exports = router;
