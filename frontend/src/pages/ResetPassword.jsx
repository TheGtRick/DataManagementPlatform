import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./ForgotPassword.css";
// Component for resetting a user's password using a token from the URL
export default function ResetPassword() {
  // State variables for password input fields
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  // State variables for error and success messages
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  // Hook for programmatic navigation
  const navigate = useNavigate();

  // Extract the token from the URL (e.g., /reset-password/:token)

  const { token } = useParams(); // token from <uuid:token> in URL
  // Function triggered on form submission
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");
    // Check if passwords match
    if (password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }

    try {
      // Send password reset request to backend API
      const response = await fetch(
        `http://192.168.64.112/api/reset-password/${token}/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            password,
            confirm_password: confirmPassword,
          }),
        }
      );
      // If the response is successful (status 201), navigate to the login page
      // Otherwise, display an error message
      const data = await response.json();
      if (response.status === 201) {
        setSuccessMessage("Password has been reset successfully!");
        setTimeout(() => navigate("/login"), 2000);
      } else {
        const errorData = await response.json();
        setError(errorData.error || "Failed to reset password.");
      }
    } catch (error) {
      console.error("Error:", error);
      setError("An error occurred while resetting the password.");
    }
  };

  return (
    <div className="forgot-password-page">
      <div className="forgot-password-container">
        <img src="/Images/Logo2.svg" alt="Logo" className="login-logo" />
        <h2>Reset Password</h2>
        <form className="forgot-password-form" onSubmit={handleResetPassword}>
          <input
            type="password"
            placeholder="New password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Confirm password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
          {/* Conditional message rendering */}
          {error && <p style={{ color: "red" }}>{error}</p>}
          {successMessage && <p style={{ color: "green" }}>{successMessage}</p>}
          <button type="submit">Reset Password</button>
        </form>
        {/* Link to return to login page */}
        <p className="forgot-password-footer-text">
          Remembered your password? <a href="/login">Back to Login</a>
        </p>
      </div>
    </div>
  );
}
