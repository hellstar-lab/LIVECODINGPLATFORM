// yeh roomSlice hai — coding room ka data yahan store hoga, jaise participants kaun-kaun hain
import { createSlice, PayloadAction } from "@reduxjs/toolkit"; // Redux Toolkit import kiya

// ek participant ka type define kiya — room mein jo log hain unka data
interface Participant {
  id: string; // participant ka unique id
  name: string; // participant ka naam
  isHost: boolean; // kya yeh room ka host hai?
  color: string; // participant ka cursor color — collaborative editing mein dikhega
}

// RoomState ka type — poore room ka data
interface RoomState {
  roomId: string | null; // room ka unique ID, null matlab koi room join nahi kiya
  roomName: string; // room ka naam
  participants: Participant[]; // room mein saare log ki list
  isConnected: boolean; // kya WebSocket se connected hai?
  isHost: boolean; // kya main room ka host hoon?
}

// initial state — room join karne se pehle ki state
const initialState: RoomState = {
  roomId: null, // shuruat mein koi room nahi
  roomName: "", // room ka naam khaali hai
  participants: [], // koi participant nahi hai abhi
  isConnected: false, // abhi connected nahi
  isHost: false, // main host nahi hoon abhi
};

// roomSlice banaya
const roomSlice = createSlice({
  name: "room", // slice ka naam
  initialState, // initial state
  reducers: {
    // room join karne pe yeh action call hoga
    joinRoom: (state, action: PayloadAction<{ roomId: string; roomName: string; isHost: boolean }>) => {
      state.roomId = action.payload.roomId; // room ID save kar li
      state.roomName = action.payload.roomName; // room ka naam save kiya
      state.isHost = action.payload.isHost; // host hai ya nahi set kiya
      state.isConnected = true; // connected ho gaye
    },
    // room leave karne pe yeh action call hoga
    leaveRoom: (state) => {
      state.roomId = null; // room ID hata di
      state.roomName = ""; // naam clear kar diya
      state.participants = []; // saare participants hata diye
      state.isConnected = false; // disconnect ho gaye
      state.isHost = false; // host nahi raha
    },
    // naya participant aaya to usse list mein add karo
    addParticipant: (state, action: PayloadAction<Participant>) => {
      state.participants.push(action.payload); // naye participant ko array mein daala
    },
    // participant room chodh gaya to usse list se hatao
    removeParticipant: (state, action: PayloadAction<string>) => {
      state.participants = state.participants.filter(
        (p) => p.id !== action.payload // jo id match kare usse hatao, baaki sab rakho
      );
    },
    // sabhi participants ek saath set karne ke liye — jab room join karo to initial list milti hai
    setParticipants: (state, action: PayloadAction<Participant[]>) => {
      state.participants = action.payload; // poori list replace kar di
    },
  },
});

// actions export kiye
export const { joinRoom, leaveRoom, addParticipant, removeParticipant, setParticipants } = roomSlice.actions;

// reducer export kiya
export default roomSlice.reducer;
