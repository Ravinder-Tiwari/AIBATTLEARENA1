import {
  createChat,
  getAvailableModels,
  getMyChats,
  getMessages,
  voteMessage,
} from "../services/chat.api";
import {
  setChats,
  setCurrentChatId,
  setLoading,
  createNewChat,
  addNewMessage,
  updateMessageContent,
  addMessages,
  createProject,
  setCurrentProjectId,
  setAvailableModels,
} from "../state/chat.slice";
import { useDispatch, useSelector } from "react-redux";

const useChat = () => {
  const dispatch = useDispatch();
  const {
    chats = {},
    selectedModels = [],
    judgeModelId = "auto",
  } = useSelector((state) => state.chat || {});

  const handleLoadModels = async () => {
    try {
      const data = await getAvailableModels();
      dispatch(
        setAvailableModels({
          models: data.models || [],
          defaultSelectedIds: data.defaultSelectedIds || [],
          maxModels: data.maxModels || 4,
        })
      );
      return data;
    } catch (err) {
      console.error("Failed to load available models:", err);
      return null;
    }
  };

  const handleCreateProject = (name) => {
    const id = `project-${Date.now()}`;
    dispatch(createProject({ id, name }));
    return id;
  };

  const handleSetCurrentProject = (projectId) => {
    dispatch(setCurrentProjectId(projectId));
  };

  const handleChat = async ({ message, chatId }) => {
    try {
      dispatch(setLoading(true));

      const response = await createChat({
        message,
        chatId,
        selectedModels,
        judgeModelId,
      });

      const newChatId = chatId || response.chat._id;

      if (!chatId) {
        dispatch(
          createNewChat({
            chatId: newChatId,
            title: response.title,
          })
        );
        dispatch(setCurrentChatId(newChatId));
      }

      dispatch(
        addNewMessage({
          chatId: newChatId,
          content: message,
          role: "user",
        })
      );

      if (response.aiMessage) {
        dispatch(
          addNewMessage({
            chatId: newChatId,
            id: response.aiMessage._id || response.aiMessage.id,
            content: response.aiMessage.content,
            role: "ai",
          })
        );
      }
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleVote = async ({ chatId, messageId, winnerModelId }) => {
    if (!chatId || !messageId) return;
    try {
      const data = await voteMessage({ messageId, winnerModelId });
      if (data?.aiMessage?.content) {
        dispatch(
          updateMessageContent({
            chatId,
            messageId,
            content: data.aiMessage.content,
          })
        );
      }
    } catch (err) {
      console.error("Failed to save vote:", err);
    }
  };

  const handleGetMyChats = async () => {
    try {
      const response = await getMyChats();
      const chatsData = {};
      if (response.chats) {
        response.chats.forEach((chat) => {
          chatsData[chat._id] = {
            id: chat._id,
            title: chat.title,
            messages: [],
            lastUpdated: chat.updatedAt || chat.createdAt,
          };
        });
        dispatch(setChats(chatsData));
      }
      return response;
    } catch (err) {
      throw err?.response?.data || { message: "Failed to fetch chats" };
    }
  };

  const handleGetMessages = async (chatId) => {
    try {
      dispatch(setLoading(true));
      const response = await getMessages(chatId);

      if (response.messages) {
        if (chats[chatId]?.messages.length === 0) {
          dispatch(
            addMessages({
              chatId,
              messages: response.messages.map((msg) => ({
                id: msg._id || msg.id,
                content: msg.content,
                role: msg.role,
              })),
            })
          );
        }
      }
      dispatch(setCurrentChatId(chatId));
      return response;
    } catch (err) {
      throw err?.response?.data || { message: "Failed to fetch messages" };
    } finally {
      dispatch(setLoading(false));
    }
  };

  return {
    handleChat,
    handleVote,
    handleLoadModels,
    handleGetMyChats,
    handleGetMessages,
    handleCreateProject,
    handleSetCurrentProject,
  };
};

export default useChat;
