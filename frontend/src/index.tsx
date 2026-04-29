// yeh index.tsx hai — yeh app ka entry point hai, yahan se sab kuch start hota hai
import React from "react"; // React import kiya — JSX ke liye zaroori
import ReactDOM from "react-dom/client"; // ReactDOM — React ko actual HTML DOM mein render karta hai
import { Provider } from "react-redux"; // Provider — Redux store ko poori app mein available karta hai
import App from "./App"; // root App component import kiya
import store from "./store/store"; // Redux store import kiya

// index.html mein 'root' id wala div dhundha
const rootElement = document.getElementById("root"); // HTML mein <div id="root"> milega yahan

// agar root element nahi mila to error throw karo — yeh defensive programming hai
if (!rootElement) {
  throw new Error("Root element nahi mila! index.html mein <div id='root'> check karo."); // clear error message
}

// React 18 ka naya API — createRoot use kiya
const root = ReactDOM.createRoot(rootElement); // root banaya

// app render kiya
root.render(
  <React.StrictMode>
    {/* StrictMode — development mein extra warnings deta hai — production mein koi effect nahi */}
    <Provider store={store}>
      {/* Provider — store prop se Redux store pass kiya — poori app mein available ho jayega */}
      <App />
      {/* App — root component — routing aur saare pages yahan se handle hote hain */}
    </Provider>
  </React.StrictMode>
);
// yeh code ek baar chalega jab page load hoga — React tree initialize hogi
