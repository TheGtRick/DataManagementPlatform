import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ForgotPassword.css";

export default function ForgotPassword() {
  // State variables for form input, success, and error messages
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  // Function to handle the password reset request
  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    try {
      // Send password reset request to the backend
      const response = await fetch(
        "http://192.168.64.112/api/forgot-password/",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email }),
        }
      );

      if (response.ok) {
        // Show success message if request is successful
        setSuccessMessage("Password reset email sent!");
      } else {
        // Display backend error if provided
        const errorData = await response.json();
        setError(errorData.error || "Failed to send password reset email.");
      }
    } catch (error) {
      console.error("Error:", error);
      setError("An error occurred while sending the reset email.");
    }
  };

  return (
    <div className="forgot-password-page">
      <div className="forgot-password-container">
        <img src="/Images/Logo2.svg" alt="Logo" className="login-logo" />
        <h2>Forgot Password</h2>
        <form className="forgot-password-form" onSubmit={handleForgotPassword}>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {/* Display error or success message */}
          {error && <p style={{ color: "red" }}>{error}</p>}
          {successMessage && <p style={{ color: "green" }}>{successMessage}</p>}
          <button type="submit">Send Reset Link</button>
        </form>
        {/* Link back to login */}
        <p className="forgot-password-footer-text">
          Remember your password? <a href="/login">Back to Login</a>
        </p>
      </div>
    </div>
  );
}
