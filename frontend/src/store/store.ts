// yeh store.ts hai — yeh poore Redux ka "dil" hai, saare slices yahan combine hote hain
import { configureStore } from "@reduxjs/toolkit"; // configureStore se hum store banate hain

// saare reducers import kar liye — har slice ka reducer separately import karna padta hai
import authReducer from "./slices/authSlice"; // auth slice ka reducer
import editorReducer from "./slices/editorSlice"; // editor slice ka reducer
import roomReducer from "./slices/roomSlice"; // room slice ka reducer
import executionReducer from "./slices/executionSlice"; // execution slice ka reducer
import chatReducer from "./slices/chatSlice"; // chat slice ka reducer

// store banaya — configureStore ke andar saare reducers daal diye
const store = configureStore({
  reducer: {
    auth: authReducer, // auth state yahan milegi — store.auth se access hogi
    editor: editorReducer, // editor state yahan milegi — store.editor se access hogi
    room: roomReducer, // room state yahan milegi — store.room se access hogi
    execution: executionReducer, // execution state yahan milegi — store.execution se access hogi
    chat: chatReducer, // chat state yahan milegi — store.chat se access hogi
  },
});

// RootState type export kiya — yeh poore store ka type hai
// useSelector mein yeh type use hoga
export type RootState = ReturnType<typeof store.getState>;
// ReturnType matlab — getState function jo return karta hai uska type

// AppDispatch type export kiya — dispatch function ka type
// useDispatch mein yeh type use hoga
export type AppDispatch = typeof store.dispatch;
// typeof matlab — store.dispatch ka TypeScript type nikaal lo

// store export kiya — index.tsx mein Provider ko pass karenge
export default store;
