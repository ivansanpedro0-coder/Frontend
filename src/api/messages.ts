import { request } from "./users";
export type ChatMessage = { id: string | number; userId: string; userName: string; senderId: string; senderName: string; senderRole: "admin" | "user"; text: string; sentAt: string; readBy: string[] };
export const getMessages = async (): Promise<ChatMessage[]> => (await request<{ data: ChatMessage[] }>("/api/messages")).data;
export const sendMessage = async (text: string, userId?: string): Promise<ChatMessage> => (await request<{ data: ChatMessage }>("/api/messages", { method: "POST", body: JSON.stringify({ text, ...(userId ? { userId } : {}) }) })).data;
export const markConversationRead = async (userId: string): Promise<void> => { await request(`/api/messages/${userId}/read`, { method: "POST" }); };
