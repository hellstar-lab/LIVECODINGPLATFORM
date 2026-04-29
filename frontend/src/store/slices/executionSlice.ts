// yeh executionSlice hai — jab code run karein to uska output, errors aur loading state yahan rahega
import { createSlice, PayloadAction } from "@reduxjs/toolkit"; // Redux Toolkit import kiya

// ExecutionState ka type — code execution ke baad jo data aata hai
interface ExecutionState {
  output: string; // code ka output — console mein jo print hua
  error: string | null; // agar koi error aayi ho to, nahi to null
  isRunning: boolean; // kya code abhi run ho raha hai — loading state
  executionTime: number | null; // code run hone mein kitna time laga — milliseconds mein
  stdin: string; // user ka input — programs jo terminal se padhte hain
}

// initial state — koi code abhi run nahi kiya
const initialState: ExecutionState = {
  output: "", // output khaali hai abhi
  error: null, // koi error nahi abhi
  isRunning: false, // code run nahi ho raha abhi
  executionTime: null, // time bhi nahi pata abhi
  stdin: "", // input khaali hai
};

// executionSlice banaya
const executionSlice = createSlice({
  name: "execution", // slice ka naam
  initialState, // initial state
  reducers: {
    // jab code run karna start karein tab yeh action call karo
    startExecution: (state) => {
      state.isRunning = true; // loading start ho gayi
      state.output = ""; // purana output clear kar do
      state.error = null; // purani error clear kar do
      state.executionTime = null; // purana time clear kar do
    },
    // jab code successfully run ho jaye tab yeh action call karo
    executionSuccess: (state, action: PayloadAction<{ output: string; executionTime: number }>) => {
      state.isRunning = false; // loading khatam
      state.output = action.payload.output; // output save kar liya
      state.executionTime = action.payload.executionTime; // time save kar liya
      state.error = null; // koi error nahi thi
    },
    // jab code run karne mein error aaye tab yeh call karo
    executionFailure: (state, action: PayloadAction<string>) => {
      state.isRunning = false; // loading khatam
      state.error = action.payload; // error message save kar liya
      state.output = ""; // output khaali rakhenge
    },
    // output panel clear karne ke liye
    clearOutput: (state) => {
      state.output = "";
      state.error = null;
      state.executionTime = null;
    },
    setStdin: (state, action: PayloadAction<string>) => {
      state.stdin = action.payload;
    },
    executionDone: (state) => {
      state.isRunning = false;
    },
  },
});

export const { startExecution, executionSuccess, executionFailure, clearOutput, setStdin, executionDone } = executionSlice.actions;

// reducer export kiya
export default executionSlice.reducer;
