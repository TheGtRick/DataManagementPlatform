// src/components/ProtectedRoute.jsx
import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { UserContext } from "../contexts/UserContext";
// Component that restricts access to authenticated users only
export default function ProtectedRoute({ children }) {
  const { user } = useContext(UserContext);
  const token = localStorage.getItem("access_token");
  // If no valid token or user is missing, redirect to login page
  if (!token || !user.username) {
    return <Navigate to="/login" replace />;
  }
  // Otherwise, render the protected child components
  return children;
}
