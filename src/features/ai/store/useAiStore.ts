import { create } from 'zustand';
import { AIChatMessage } from '../types';

interface AiChatState {
  currentSessionId: string | null;
  sessionTitle: string | null;
  messages: AIChatMessage[];
  isLoading: boolean;
  isPaginatingOlderMessages: boolean;
  
  activeGroupId: string | null;
  activeFriendId: string | null;

  setSessionId: (id: string | null) => void;
  setSessionTitle: (title: string | null) => void;
  setMessages: (messages: AIChatMessage[]) => void;
  addMessage: (message: AIChatMessage) => void;
  setIsLoading: (isLoading: boolean) => void;
  setIsPaginatingOlderMessages: (isPaginating: boolean) => void;
  setActiveGroupId: (id: string | null) => void;
  setActiveFriendId: (id: string | null) => void;
  resetChat: () => void;
}

export const useAiStore = create<AiChatState>((set) => ({
  currentSessionId: null,
  sessionTitle: null,
  messages: [],
  isLoading: false,
  isPaginatingOlderMessages: false,
  
  activeGroupId: null,
  activeFriendId: null,

  setSessionId: (id) => set({ currentSessionId: id }),
  setSessionTitle: (title) => set({ sessionTitle: title }),
  setMessages: (messages) => set({ messages }),
  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
  setIsLoading: (isLoading) => set({ isLoading }),
  setIsPaginatingOlderMessages: (isPaginating) => set({ isPaginatingOlderMessages: isPaginating }),
  setActiveGroupId: (id) => set({ activeGroupId: id }),
  setActiveFriendId: (id) => set({ activeFriendId: id }),
  resetChat: () => set({ currentSessionId: null, sessionTitle: null, messages: [], activeGroupId: null, activeFriendId: null })
}));
