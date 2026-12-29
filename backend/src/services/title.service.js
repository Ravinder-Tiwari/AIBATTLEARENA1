import { cohereModel } from "./models.service.js";

export const getTitle = async (content) => {
    try {
        const prompt = `Generate a concise and descriptive title for a chat conversation based on the following content: ${content} 
        The title should be short, ideally under 2-4 words, and should capture the essence of the conversation. Avoid using generic titles like "Chat" or "Conversation".`;

        const response = await cohereModel.invoke(prompt);

        const title = String(response.content)
            .trim()
            .replace(/^["']|["']$/g, "");
            
        return title || "New Chat";
    }
    catch (error) {
        console.error("Error generating title:", error);
        return content ? content.slice(0, 30) : "New Chat";
    }
}