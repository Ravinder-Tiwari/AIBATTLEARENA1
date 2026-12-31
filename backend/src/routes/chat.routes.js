import { Router } from "express";
import { authUser } from "../middleware/auth.middleware.js";
import {
  createChat,
  getChats,
  getMessages,
  getModels,
  deleteChat,
  voteMessage,
} from "../controllers/chat.controller.js";

const chatRouter = Router();

// List available free LLM models
chatRouter.get("/models", getModels);

// Create a new chat
chatRouter.post("/", authUser, createChat);

// Send message to existing chat
chatRouter.post("/:chatId/message", authUser, createChat);

// Save user's vote for best answer on an AI message
chatRouter.patch("/messages/:messageId/vote", authUser, voteMessage);

// Get all chats of logged-in user
chatRouter.get("/getMyChats", authUser, getChats);

// Get messages of a specific chat
chatRouter.get("/:chatId/messages", authUser, getMessages);

// Delete a chat
chatRouter.delete("/:chatId", authUser, deleteChat);

export default chatRouter;
