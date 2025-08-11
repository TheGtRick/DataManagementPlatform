import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import "./profile.css";
import defaultAvatar from "/Images/user.png";
import Topbar from "../components/Topbar";
import { UserContext } from "../contexts/UserContext";
import ProfileTabs from "../components/ProfileTabs";

export default function Profile() {
  const { user, setUser } = useContext(UserContext);
  const navigate = useNavigate();
  // UI state management
  const [isEditing, setIsEditing] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Handle profile image upload
  const handleFileChange = async (e) => {
    setSuccess("");
    setError("");

    const file = e.target.files[0];
    if (!file) return;
    // Preview the uploaded image immediately
    const reader = new FileReader();
    reader.onload = () => {
      setUser((prev) => ({ ...prev, profilePic: reader.result }));
    };
    reader.readAsDataURL(file);

    try {
      const formData = new FormData();
      formData.append("profile_image", file);
      // Upload image to server
      const response = await fetch(
        "http://192.168.64.112/api/upload-profile-image/",
        {
          method: "POST",
          headers: { token: localStorage.getItem("access_token") },
          body: formData,
        }
      );

      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Image upload failed.");
        return;
      }

      setUser((prev) => ({ ...prev, profilePic: data.profile_image }));
      setSuccess("Profile image updated successfully.");
    } catch (err) {
      console.error("Error uploading image:", err);
      setError("Error uploading image.");
    }
  };
  // Handle field changes in edit mode
  const handleChange = (e) => {
    const { name, value } = e.target;
    setUser((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    setSuccess("");
    setError("");

    try {
      const token = localStorage.getItem("access_token");
      const response = await fetch("http://192.168.64.112/api/update-user/", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          token: token,
        },
        body: JSON.stringify({
          username: user.username,
          first_name: user.firstName,
          last_name: user.lastName,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Update failed.");
        return;
      }

      setSuccess("Profile updated successfully!");
      setTimeout(() => {
        setSuccess("");
        setIsEditing(false);
      }, 1250);
    } catch (err) {
      console.error("Error saving profile:", err);
      setError("Something went wrong while saving your profile.");
    }
  };

  // Change user password
  const handleChangePassword = async () => {
    setPasswordError("");
    setPasswordSuccess("");

    try {
      const token = localStorage.getItem("access_token");
      const response = await fetch(
        "http://192.168.64.112/api/update-password/",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            token: token,
          },
          body: JSON.stringify({
            new_password: newPassword,
            confirm_password: confirmPassword,
          }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        setPasswordError(data.error || "Password update failed.");
        return;
      }

      setPasswordSuccess("Password updated successfully.");
      setTimeout(() => {
        setShowPasswordModal(false);
        setNewPassword("");
        setConfirmPassword("");
        setPasswordSuccess("");
      }, 1500);
    } catch (err) {
      setPasswordError("Error updating password.");
    }
  };

  // Permanently delete the user's account
  const handleDeleteAccount = async () => {
    try {
      const token = localStorage.getItem("access_token");
      const response = await fetch("http://192.168.64.112/api/delete-user/", {
        method: "DELETE",
        headers: { token: token },
      });

      if (!response.ok) {
        const data = await response.json();
        setDeleteError(data.error || "Account deletion failed.");
        return;
      }

      localStorage.clear();
      navigate("/register");
    } catch (err) {
      setDeleteError("Error deleting account.");
    }
  };

  return (
    <div className="page-container">
      <Topbar />
      <div className="profile-page">
        <section className="detail-section">
          <div className="profile-container">
            <div className="profile-left">
              <label className="file-input-label">
                <img
                  src={user.profilePic || defaultAvatar}
                  alt="Profile"
                  className="profile-avatar"
                />
                {isEditing && (
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                  />
                )}
              </label>
              <h3>
                {user.firstName} {user.lastName}
              </h3>
              {isEditing && <p className="user-role">Change profile picture</p>}
            </div>

            <div className="profile-right">
              <div className="profile-readonly-field">
                <label>First Name:</label>
                {isEditing ? (
                  <input
                    type="text"
                    name="firstName"
                    value={user.firstName || ""}
                    onChange={handleChange}
                  />
                ) : (
                  <span>{user.firstName}</span>
                )}
              </div>

              <div className="profile-readonly-field">
                <label>Last Name:</label>
                {isEditing ? (
                  <input
                    type="text"
                    name="lastName"
                    value={user.lastName || ""}
                    onChange={handleChange}
                  />
                ) : (
                  <span>{user.lastName}</span>
                )}
              </div>

              <div className="profile-readonly-field">
                <label>Username:</label>
                {isEditing ? (
                  <input
                    type="text"
                    name="username"
                    value={user.username || ""}
                    onChange={handleChange}
                  />
                ) : (
                  <span>{user.username}</span>
                )}
              </div>

              <div className="profile-readonly-field">
                <label>Email:</label>
                <span>{user.email}</span>
              </div>

              {success && <p className="success-message">{success}</p>}
              {error && <p className="error-message">{error}</p>}

              <div className="button-row-split">
                <button
                  className="save-button"
                  onClick={() =>
                    isEditing ? handleSave() : setIsEditing(true)
                  }
                >
                  {isEditing ? "Save" : "Edit Profile"}
                </button>

                <button
                  className="save-button"
                  onClick={() => setShowPasswordModal(true)}
                  style={{ visibility: isEditing ? "visible" : "hidden" }}
                >
                  {" "}
                  Change Password
                </button>

                <button
                  className="logout-button"
                  onClick={() => setShowDeleteModal(true)}
                  style={{ visibility: isEditing ? "visible" : "hidden" }}
                >
                  {" "}
                  Delete Account
                </button>

                <button
                  className="logout-button"
                  onClick={() => {
                    localStorage.clear();
                    window.location.href = "/login";
                  }}
                >
                  {" "}
                  Logout
                </button>
              </div>
            </div>
          </div>
        </section>

        <ProfileTabs />

        {showPasswordModal && (
          <div className="password-modal">
            <div className="password-modal-content">
              <h3>Change Password</h3>
              <input
                type="password"
                placeholder="New Password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <input
                type="password"
                placeholder="Confirm Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              {passwordError && (
                <p className="error-message">{passwordError}</p>
              )}
              {passwordSuccess && (
                <p className="success-message">{passwordSuccess}</p>
              )}
              <div className="button-row-split modal-buttons">
                <button className="save-button" onClick={handleChangePassword}>
                  Save
                </button>
                <button
                  className="logout-button"
                  onClick={() => setShowPasswordModal(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {showDeleteModal && (
          <div className="password-modal">
            <div className="password-modal-content">
              <h3>Are you sure you want to delete your account?</h3>
              <p className="modal-description">
                This action is irreversible. All your data will be permanently
                lost.
              </p>
              {deleteError && <p className="error-message">{deleteError}</p>}
              <div className="button-row-split modal-buttons">
                <button
                  className="logout-button red-button"
                  onClick={handleDeleteAccount}
                >
                  Yes, Delete
                </button>
                <button
                  className="save-button"
                  onClick={() => setShowDeleteModal(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
