import chatModel from "../models/chat.model.js";
import messageModel from "../models/message.model.js";
import useGraph from "../services/graph.ai.service.js";
import { getTitle } from "../services/title.service.js";
import {
  getAvailableModels,
  getDefaultJudgeId,
  getDefaultSelectedIds,
} from "../services/models.service.js";

const MAX_SELECTED_MODELS = 4;

// List available free LLM models configured in the backend
export async function getModels(req, res) {
  try {
    const models = getAvailableModels();
    res.status(200).json({
      models,
      defaultSelectedIds: getDefaultSelectedIds(),
      defaultJudgeId: getDefaultJudgeId(),
      maxModels: MAX_SELECTED_MODELS,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

// Create a new chat or send a message to an existing chat
export async function createChat(req, res) {
  try {
    const { message, selectedModels, judgeModelId } = req.body;
    const { chatId } = req.params;

    const cleanMessage = String(message ?? "").trim();
    if (!cleanMessage) {
      return res.status(400).json({ message: "Message cannot be empty" });
    }

    // Validate selected model IDs against currently available free models
    const availableModels = getAvailableModels().filter((m) => m.available);
    const availableIds = new Set(availableModels.map((m) => m.id));

    let validModelIds = [];
    if (Array.isArray(selectedModels) && selectedModels.length > 0) {
      validModelIds = [
        ...new Set(
          selectedModels
            .map((id) => String(id).trim())
            .filter((id) => availableIds.has(id))
        ),
      ].slice(0, MAX_SELECTED_MODELS);
    }

    if (validModelIds.length === 0) {
      validModelIds = getDefaultSelectedIds();
    }

    const validJudgeId =
      judgeModelId &&
      judgeModelId !== "auto" &&
      availableIds.has(String(judgeModelId))
        ? String(judgeModelId)
        : getDefaultJudgeId();

    let title = null;
    let chat = null;

    if (!chatId) {
      title = await getTitle(cleanMessage);
      chat = await chatModel.create({
        user: req.user.id,
        title,
      });
    }

    const targetChatId = chatId || chat._id;

    await messageModel.create({
      chat: targetChatId,
      content: cleanMessage,
      role: "user",
    });

    const messages = await messageModel
      .find({ chat: targetChatId })
      .sort({ createdAt: 1 });

    const lastMessages = messages.slice(-6);
    const conversation = lastMessages
      .map((m) => `${m.role}: ${m.content}`)
      .join("\n");

    const result = await useGraph(conversation, {
      selectedModelIds: validModelIds,
      judgeModelId: validJudgeId,
    });

    const aiPayload = {
      version: 2,
      problem: cleanMessage,
      selectedModelIds: validModelIds,
      solutions: result.solutions,
      judge_result: result.judge_result,
      userVote: null,
    };

    const aiMessage = await messageModel.create({
      chat: targetChatId,
      content: JSON.stringify(aiPayload),
      role: "ai",
    });

    res.status(201).json({
      title,
      chat,
      aiMessage,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

// Save the user's manual "best answer" vote on an AI comparison message
export async function voteMessage(req, res) {
  try {
    const { messageId } = req.params;
    const { winnerModelId } = req.body;

    const msg = await messageModel.findById(messageId);
    if (!msg || msg.role !== "ai") {
      return res.status(404).json({ message: "AI message not found" });
    }

    const chat = await chatModel.findById(msg.chat);
    if (!chat || String(chat.user) !== String(req.user.id)) {
      return res.status(403).json({ message: "Not authorized to vote on this message" });
    }

    let parsed;
    try {
      parsed = JSON.parse(msg.content);
    } catch {
      return res.status(400).json({ message: "Message content is not comparable JSON" });
    }

    parsed.userVote = winnerModelId ? String(winnerModelId) : null;
    msg.content = JSON.stringify(parsed);
    await msg.save();

    res.status(200).json({
      message: "Vote saved",
      aiMessage: msg,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

// Get all chats of logged-in user
export async function getChats(req, res) {
  try {
    const user = req.user;
    const chats = await chatModel.find({ user: user.id });

    res.status(200).json({
      message: "Chats fetched successfully",
      chats,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

// Get messages of a specific chat
export async function getMessages(req, res) {
  try {
    const { chatId } = req.params;
    const messages = await messageModel
      .find({ chat: chatId })
      .sort({ createdAt: 1 });
    res.status(200).json({
      message: "Messages fetched successfully",
      messages,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

// Delete a chat
export async function deleteChat(req, res) {
  try {
    const { chatId } = req.params;
    await messageModel.deleteMany({ chat: chatId });
    await chatModel.findByIdAndDelete(chatId);
    res.status(200).json({
      message: "Chat deleted successfully",
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}
