import { createSlice } from "@reduxjs/toolkit";

const STORAGE_KEYS = {
  selectedModels: "ai_arena_selected_models",
  judgeModelId: "ai_arena_judge_model",
};

function loadSelectedModels() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.selectedModels);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadJudgeModelId() {
  try {
    return localStorage.getItem(STORAGE_KEYS.judgeModelId) || "auto";
  } catch {
    return "auto";
  }
}

function persistSelectedModels(ids) {
  try {
    localStorage.setItem(STORAGE_KEYS.selectedModels, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

function persistJudgeModelId(id) {
  try {
    localStorage.setItem(STORAGE_KEYS.judgeModelId, id || "auto");
  } catch {
    // ignore storage errors
  }
}

const chatSlice = createSlice({
  name: "chat",
  initialState: {
    chats: {},
    projects: {}, // { id: { name, chatIds: [] } }
    currentProjectId: null,
    currentChatId: null,
    availableModels: [],
    selectedModels: loadSelectedModels(),
    judgeModelId: loadJudgeModelId(),
    maxModels: 4,
    isLoading: false,
    error: null,
  },
  reducers: {
    createProject: (state, action) => {
      const { id, name } = action.payload;
      state.projects[id] = {
        id,
        name,
        chatIds: [],
      };
      state.currentProjectId = id;
    },
    setCurrentProjectId: (state, action) => {
      state.currentProjectId = action.payload;
    },
    createNewChat: (state, action) => {
      const { chatId, title } = action.payload;
      state.chats[chatId] = {
        id: chatId,
        title,
        messages: [],
        projectId: state.currentProjectId,
        lastUpdated: new Date().toISOString(),
      };
      if (state.currentProjectId && state.projects[state.currentProjectId]) {
        state.projects[state.currentProjectId].chatIds.push(chatId);
      }
    },
    addNewMessage: (state, action) => {
      const { chatId, id, content, role } = action.payload;
      if (state.chats[chatId]) {
        state.chats[chatId].messages.push({ id, content, role });
      }
    },
    updateMessageContent: (state, action) => {
      const { chatId, messageId, content } = action.payload;
      const messages = state.chats[chatId]?.messages;
      if (!messages) return;
      const target = messages.find((m) => m.id === messageId);
      if (target) {
        target.content = content;
      }
    },
    addMessages: (state, action) => {
      const { chatId, messages } = action.payload;
      if (state.chats[chatId]) {
        state.chats[chatId].messages.push(...messages);
      }
    },
    setChats: (state, action) => {
      state.chats = action.payload;
    },
    setProjects: (state, action) => {
      state.projects = action.payload;
    },
    setCurrentChatId: (state, action) => {
      state.currentChatId = action.payload;
    },
    setAvailableModels: (state, action) => {
      const { models = [], defaultSelectedIds = [], maxModels = 4 } = action.payload;
      state.availableModels = models;
      state.maxModels = maxModels;

      const validIds = new Set(models.filter((m) => m.available).map((m) => m.id));
      const kept = state.selectedModels.filter((id) => validIds.has(id)).slice(0, maxModels);

      if (kept.length > 0) {
        state.selectedModels = kept;
      } else {
        state.selectedModels = defaultSelectedIds.filter((id) => validIds.has(id)).slice(0, maxModels);
      }
      persistSelectedModels(state.selectedModels);

      if (state.judgeModelId !== "auto" && !validIds.has(state.judgeModelId)) {
        state.judgeModelId = "auto";
        persistJudgeModelId("auto");
      }
    },
    toggleSelectedModel: (state, action) => {
      const modelId = action.payload;
      const model = state.availableModels.find((m) => m.id === modelId);
      if (!model || !model.available) return;

      const exists = state.selectedModels.includes(modelId);
      if (exists) {
        if (state.selectedModels.length <= 1) return; // keep at least 1 selected
        state.selectedModels = state.selectedModels.filter((id) => id !== modelId);
      } else {
        if (state.selectedModels.length >= state.maxModels) return;
        state.selectedModels.push(modelId);
      }
      persistSelectedModels(state.selectedModels);
    },
    setSelectedModels: (state, action) => {
      const ids = Array.isArray(action.payload) ? action.payload.slice(0, state.maxModels) : [];
      state.selectedModels = ids;
      persistSelectedModels(ids);
    },
    setJudgeModelId: (state, action) => {
      state.judgeModelId = action.payload || "auto";
      persistJudgeModelId(state.judgeModelId);
    },
    setLoading: (state, action) => {
      state.isLoading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
  },
});

export const {
  createProject,
  setCurrentProjectId,
  createNewChat,
  addNewMessage,
  updateMessageContent,
  setChats,
  setProjects,
  setCurrentChatId,
  addMessages,
  setAvailableModels,
  toggleSelectedModel,
  setSelectedModels,
  setJudgeModelId,
  setLoading,
  setError,
} = chatSlice.actions;

export default chatSlice.reducer;
