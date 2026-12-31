import axios from "axios";

const chatApiInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL + "/api/chat",
  withCredentials: true,
});

export const getAvailableModels = async () => {
  try {
    const response = await chatApiInstance.get("/models");
    return response.data;
  } catch (err) {
    throw err.response?.data || { message: "Failed to fetch models" };
  }
};

export const createChat = async ({
  message,
  chatId,
  selectedModels,
  judgeModelId,
}) => {
  try {
    const payload = {
      message,
      ...(Array.isArray(selectedModels) && selectedModels.length > 0
        ? { selectedModels }
        : {}),
      ...(judgeModelId ? { judgeModelId } : {}),
    };
    if (chatId) {
      const response = await chatApiInstance.post(`/${chatId}/message`, payload);
      return response.data;
    }
    const response = await chatApiInstance.post("/", payload);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: "Chat creation failed" };
  }
};

export const voteMessage = async ({ messageId, winnerModelId }) => {
  try {
    const response = await chatApiInstance.patch(`/messages/${messageId}/vote`, {
      winnerModelId,
    });
    return response.data;
  } catch (err) {
    throw err.response?.data || { message: "Failed to save vote" };
  }
};

export const getMyChats = async () => {
  try {
    const response = await chatApiInstance.get("/getMyChats");
    return response.data;
  } catch (err) {
    throw err.response?.data || { message: "Failed to fetch chats" };
  }
};

export const getMessages = async (chatId) => {
  try {
    const response = await chatApiInstance.get(`/${chatId}/messages`);
    return response.data;
  } catch (err) {
    throw err.response?.data || { message: "Failed to fetch messages" };
  }
};
