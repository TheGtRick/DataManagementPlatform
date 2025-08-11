// Import necessary components and pages for routing
import { Routes, Route } from "react-router-dom";
// Pages for different views
import Landing from "./pages/landing";
import Login from "./pages/login";
import Register from "./pages/register";
import ForgotPassword from "./pages/ForgotPassword";
import DetailPages from "./pages/Detailpages";
import Datasets from "./pages/Datasets";
import Profile from "./pages/Profile";
import UserPage from "./pages/Userpage";
import ResetPassword from "./pages/ResetPassword";
import EditDataset from "./pages/EditDataset";
// Component to protect routes that require authentication
import ProtectedRoute from "./components/ProtectedRoute";

// Main application component
function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} /> {/* Homepage */}
      <Route path="/login" element={<Login />} /> {/* Login page */}
      <Route path="/register" element={<Register />} />{" "}
      {/* Registration page */}
      <Route path="/forgot-password" element={<ForgotPassword />} />{" "}
      {/* Forgot password form */}
      <Route path="/reset-password/:token" element={<ResetPassword />} />{" "}
      {/* Reset password with token */}
      <Route path="/dataset/:title" element={<DetailPages />} />
      <Route path="/datasets" element={<Datasets />} />{" "}
      {/* View dataset details */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            {" "}
            <Profile />{" "}
          </ProtectedRoute>
        }
      />
      <Route path="/user/:username" element={<UserPage />} />
      <Route
        path="/edit-dataset/:title"
        element={
          <ProtectedRoute>
            {" "}
            <EditDataset />{" "}
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default App;
