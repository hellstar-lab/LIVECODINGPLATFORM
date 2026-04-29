// authSlice.ts — login/logout ka sara data yahan store hoga
// Backend se jo data aata hai usse localStorage mein bhi save karte hain
// taaki page refresh pe user logged-in rahe
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface User {
  id: string;      // backend se aata hai — JWT ke andar userId hoti hai
  username: string; // backend "username" field bhejta hai — "name" nahi
  email: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  token: string | null;
}

// Page refresh pe localStorage se restore karo
const savedToken = localStorage.getItem("jwt_token");
const savedUser  = localStorage.getItem("auth_user");

const initialState: AuthState = {
  token: savedToken,
  user: savedUser ? JSON.parse(savedUser) : null,
  isAuthenticated: !!savedToken, // token hai to authenticated samjho
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    loginSuccess: (state, action: PayloadAction<{ user: User; token: string }>) => {
      state.user            = action.payload.user;
      state.isAuthenticated = true;
      state.token           = action.payload.token;
      // localStorage mein save karo — refresh ke baad bhi kaam aayega
      localStorage.setItem("jwt_token", action.payload.token);
      localStorage.setItem("auth_user", JSON.stringify(action.payload.user));
    },

    logout: (state) => {
      state.user            = null;
      state.isAuthenticated = false;
      state.token           = null;
      // localStorage saaf karo
      localStorage.removeItem("jwt_token");
      localStorage.removeItem("auth_user");
    },
  },
});

export const { loginSuccess, logout } = authSlice.actions;
export default authSlice.reducer;
