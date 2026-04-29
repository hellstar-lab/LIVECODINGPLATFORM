// yeh editorSlice hai — Monaco editor ka sara state yahan manage hoga
import { createSlice, PayloadAction } from "@reduxjs/toolkit"; // Redux Toolkit se createSlice aur PayloadAction import kiye

// EditorState ka TypeScript type banaya — editor mein kya-kya store karna hai
interface EditorState {
  code: string; // editor mein likha hua code store karega
  language: string; // konsi programming language select hai — javascript, python, etc.
  theme: string; // editor ka theme — dark ya light
  fontSize: number; // editor ka font size kitna hai
  isReadOnly: boolean; // kya editor sirf padhne ke liye hai ya likhna bhi allowed hai
}

// initial state — app start hone pe editor ki default settings
const initialState: EditorState = {
  code: "// Start writing your code here...\nconsole.log('Hello World');", // default code jo editor mein dikhega
  language: "javascript", // default language JavaScript rakhi
  theme: "vs-dark", // default theme dark rakhi — aankhon ke liye better hai
  fontSize: 14, // default font size 14px rakhi
  isReadOnly: false, // default mein editing allowed hai
};

// editorSlice banaya — editor se related saari actions yahan hongi
const editorSlice = createSlice({
  name: "editor", // slice ka naam, DevTools mein dikh*ega
  initialState, // upar wali initial state use karenge
  reducers: {
    // code update karne ke liye action — har keypress pe yeh call hoga
    setCode: (state, action: PayloadAction<string>) => {
      state.code = action.payload; // jo naya code aaya usse state mein save kar diya
    },
    // language change karne ke liye action — dropdown se select karenge
    setLanguage: (state, action: PayloadAction<string>) => {
      state.language = action.payload; // nai language set kar di
    },
    // theme change karne ke liye action — dark/light toggle karega
    setTheme: (state, action: PayloadAction<string>) => {
      state.theme = action.payload; // nai theme set kar di
    },
    // font size change karne ke liye action
    setFontSize: (state, action: PayloadAction<number>) => {
      state.fontSize = action.payload; // naya font size set kar diya
    },
    // editor ko read-only banana ya editable karna
    setReadOnly: (state, action: PayloadAction<boolean>) => {
      state.isReadOnly = action.payload; // true ya false set kar diya
    },
  },
});

// saari actions export kar di taaki components use kar sakein
export const { setCode, setLanguage, setTheme, setFontSize, setReadOnly } = editorSlice.actions;

// reducer export kiya store ke liye
export default editorSlice.reducer;
