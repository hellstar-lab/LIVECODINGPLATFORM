// yeh chatSlice hai — chat ke saare messages yahan store honge
import { createSlice, PayloadAction } from "@reduxjs/toolkit"; // Redux Toolkit import kiya

// ek message ka type define kiya
interface ChatMessage {
  id: string; // message ka unique id — duplicate avoid karne ke liye
  userId: string; // kisne bheja — user ka id
  userName: string; // user ka naam — display karne ke liye
  text: string; // message ka content — asli baat kya hai
  timestamp: number; // kab bheja — Unix timestamp (numbers mein time)
  type: "user" | "system"; // user ka message hai ya system notification hai
}

// ChatState ka type
interface ChatState {
  messages: ChatMessage[]; // saare messages ki list
  unreadCount: number; // kitne messages abhi tak padhe nahi — badge mein dikhega
  isChatOpen: boolean; // chat panel khula hai ya band
}

// initial state
const initialState: ChatState = {
  messages: [], // shuruat mein koi message nahi
  unreadCount: 0, // koi unread message nahi
  isChatOpen: true, // chat panel by default khula hai
};

// chatSlice banaya
const chatSlice = createSlice({
  name: "chat", // slice ka naam
  initialState, // initial state
  reducers: {
    // naya message receive hua ya bheja — dono cases mein yeh call hoga
    addMessage: (state, action: PayloadAction<ChatMessage>) => {
      state.messages.push(action.payload); // message list mein daala
      if (!state.isChatOpen) { // agar chat band hai
        state.unreadCount += 1; // to unread count badhao
      }
    },
    // saare messages clear karne ke liye — room change hone pe
    clearMessages: (state) => {
      state.messages = []; // saari messages ka list khaali kar di
      state.unreadCount = 0; // unread count bhi reset kar diya
    },
    // chat panel toggle karne ke liye — open/close
    toggleChat: (state) => {
      state.isChatOpen = !state.isChatOpen; // agar khula tha to band karo, band tha to kholo
      if (state.isChatOpen) { // agar ab khul gaya hai
        state.unreadCount = 0; // to unread count reset kar do — sab padh liye
      }
    },
    // manually unread count reset karna
    resetUnreadCount: (state) => {
      state.unreadCount = 0; // unread count zero kar diya
    },
  },
});

// actions export kiye
export const { addMessage, clearMessages, toggleChat, resetUnreadCount } = chatSlice.actions;

// reducer export kiya
export default chatSlice.reducer;
