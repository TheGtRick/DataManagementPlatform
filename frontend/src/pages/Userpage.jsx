// Import React hooks and components
import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import Topbar from "../components/Topbar";
import defaultAvatar from "/Images/user.png";
import {
  FaArrowUp,
  FaImage,
  FaAlignLeft,
  FaVolumeUp,
  FaPlayCircle,
  FaTable,
  FaHeart,
  FaEye,
} from "react-icons/fa";
import "./Userpage.css";

// Main User Profile Page component
export default function UserProfile() {
  // Extract `username` from URL
  const { username } = useParams();
  // State for user data and uploaded datasets
  const [user, setUser] = useState(null);
  const [datasets, setDatasets] = useState([]);
  const [error, setError] = useState("");
  // Load user and datasets from API on mount or when username changes
  useEffect(() => {
    // Fetch user profile data
    const fetchUser = async () => {
      try {
        const response = await fetch(
          `http://192.168.64.112/api/dist-user-page/${username}/`
        );
        if (!response.ok) throw new Error("Failed to fetch user.");

        const data = await response.json();
        setUser(data);
      } catch (err) {
        console.error(err);
        setError("User not found.");
      }
    };
    // Fetch datasets uploaded by the user
    const fetchDatasets = async () => {
      try {
        const response = await fetch(
          `http://192.168.64.112/api/dist-user-datasets/${username}/`
        );
        if (!response.ok) throw new Error("Failed to fetch datasets.");

        const data = await response.json();
        setDatasets(data);
      } catch (err) {
        console.error(err);
      }
    };

    fetchUser();
    fetchDatasets();
  }, [username]);
  // Function to return appropriate icon for dataset type
  const getIcon = (type) => {
    switch (type?.toLowerCase()) {
      case "text":
        return <FaAlignLeft className="icon" />;
      case "image":
        return <FaImage className="icon" />;
      case "audio":
        return <FaVolumeUp className="icon" />;
      case "video":
        return <FaPlayCircle className="icon" />;
      case "tabular":
        return <FaTable className="icon" />;
      default:
        return null;
    }
  };
  // Render error message if user is not found
  if (error) {
    return (
      <div className="page-container">
        <Topbar />
        <div className="profile-page">
          <p className="error-message">{error}</p>
        </div>
      </div>
    );
  }
  // Render loading state while fetching user data
  if (!user) {
    return (
      <div className="page-container">
        <Topbar />
        <div className="profile-page">
          <p>Loading user profile...</p>
        </div>
      </div>
    );
  }
  // Main return (profile + dataset list)
  return (
    <div className="page-container">
      <Topbar />
      <div className="profile-page">
        <section className="detail-section">
          <div className="profile-container">
            <div className="profile-left">
              <img
                src={user.profile_image || defaultAvatar}
                alt="Profile"
                className="profile-avatar"
              />
              <h3>
                {user.first_name} {user.last_name}
              </h3>
              <p className="user-role">@{user.username}</p>
            </div>
            {/* Right panel: user fields */}
            <div className="profile-right">
              <div className="profile-readonly-field">
                <label>First Name:</label>
                <span>{user.first_name}</span>
              </div>

              <div className="profile-readonly-field">
                <label>Last Name:</label>
                <span>{user.last_name}</span>
              </div>

              <div className="profile-readonly-field">
                <label>Username:</label>
                <span>{user.username}</span>
              </div>
            </div>
          </div>
        </section>
        {/* Uploaded datasets section */}
        <div className="profile-tabs-section">
          <div className="tabs-header">
            <button className="tab-btn active">
              <FaArrowUp className="icon" /> Uploaded Datasets
            </button>
          </div>

          <div className="tab-content-scroll">
            {datasets.length === 0 ? (
              <p className="no-datasets-text">No datasets found.</p>
            ) : (
              datasets.map((ds) => (
                <Link
                  to={`/dataset/${encodeURIComponent(ds.title)}`}
                  key={ds.title}
                  className="dataset-card"
                  style={{ cursor: "pointer", textDecoration: "none" }}
                >
                  <div className="dataset-row">
                    <div className="dataset-title-icon">
                      {getIcon(ds.dataset_type || ds.type)}
                      <h4 className="dataset-title">{ds.title}</h4>
                    </div>
                    <div className="dataset-meta">
                      <span>{ds.size} MB</span>
                      <span>
                        Uploaded:{" "}
                        {new Date(
                          ds.upload_date || ds.uploadDate
                        ).toLocaleDateString()}
                      </span>
                      <span className="icon-meta">
                        <FaHeart className="icon" /> {ds.likes}
                      </span>
                      <span className="icon-meta">
                        <FaEye className="icon" /> {ds.views}
                      </span>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
