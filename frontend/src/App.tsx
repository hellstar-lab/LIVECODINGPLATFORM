// yeh App.tsx hai — poori app ka root component, routing yahan define hoti hai
import React from "react"; // React import kiya — JSX ke liye zaroori
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"; // routing ke liye sab import kiya
// BrowserRouter — URL based routing enable karta hai
// Routes — multiple Route wrap karta hai
// Route — ek specific path ke liye component define karta hai
// Navigate — programmatically redirect karta hai

// pages import kar rahe hain
import LoginPage from "./pages/LoginPage"; // login page
import DashboardPage from "./pages/DashboardPage"; // dashboard page
import EditorPage from "./pages/EditorPage"; // editor page — main page

// styles import kar rahe hain — global CSS
import "./styles/App.css"; // app ki global styling
import "./styles/components.css"; // components ki styling
import "./styles/polish.css"; // modern polish overrides

// App component — yeh root component hai, index.tsx mein render hoga
const App: React.FC = () => {
  return (
    <BrowserRouter> {/* BrowserRouter — poori app ko routing context deta hai */}
      <Routes> {/* Routes — ek time pe ek hi route match hoga */}

        {/* / path — login page */}
        <Route
          path="/" // path define kiya
          element={<LoginPage />} // is path pe LoginPage render hoga
        />

        {/* /dashboard — dashboard page */}
        <Route
          path="/dashboard" // dashboard ka path
          element={<DashboardPage />} // DashboardPage render hoga
        />

        {/* /editor/:roomId — editor page with dynamic roomId */}
        <Route
          path="/editor/:roomId" // :roomId — dynamic segment hai, URL se value milegi
          element={<EditorPage />} // EditorPage render hoga
        />

        {/* koi bhi aur path — login page pe redirect karo */}
        <Route
          path="*" // * matlab koi bhi path jo upar match nahi hua
          element={<Navigate to="/" replace />} // login pe redirect karo
          // replace prop — browser history mein naya entry nahi banata, replace karta hai
        />
      </Routes>
    </BrowserRouter>
  );
};

export default App; // App component export kiya
