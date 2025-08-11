import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  FaArrowUp,
  FaHeart,
  FaEye,
  FaImage,
  FaAlignLeft,
  FaVolumeUp,
  FaPlayCircle,
  FaTable,
} from "react-icons/fa";
import "./ProfileTabs.css";

// Main component for managing profile tabs (uploaded, liked, recent)
export default function ProfileTabs() {
  const [activeTab, setActiveTab] = useState("uploaded");
  // State holding datasets for each tab category
  const [datasets, setDatasets] = useState({
    uploaded: [],
    liked: [],
    recent: [],
  });
  // Fetch datasets for all three categories on component mount
  useEffect(() => {
    const fetchAll = async () => {
      const token = localStorage.getItem("access_token");
      const headers = { token };

      try {
        const [uploadedRes, likedRes, recentRes] = await Promise.all([
          fetch("http://192.168.64.112/api/profile-datasets/", {
            method: "GET",
            headers,
          }),
          fetch("http://192.168.64.112/api/liked-datasets/", {
            method: "GET",
            headers,
          }),
          fetch("http://192.168.64.112/api/recently-viewed-datasets/", {
            method: "GET",
            headers,
          }),
        ]);

        const [uploaded, liked, recent] = await Promise.all([
          uploadedRes.json(),
          likedRes.json(),
          recentRes.json(),
        ]);

        setDatasets({
          uploaded: uploaded || [],
          liked: liked || [],
          recent: recent || [],
        });
      } catch (err) {
        console.error("Failed to load datasets:", err);
      }
    };

    fetchAll();
  }, []);
  // Returns the appropriate icon based on dataset type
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

  return (
    <div className="profile-tabs-section">
      {/* Tab buttons for each dataset category */}
      <div className="tabs-header">
        <button
          className={`tab-btn ${activeTab === "uploaded" ? "active" : ""}`}
          onClick={() => setActiveTab("uploaded")}
        >
          <FaArrowUp className="icon" /> Uploaded Datasets
        </button>
        <button
          className={`tab-btn ${activeTab === "liked" ? "active" : ""}`}
          onClick={() => setActiveTab("liked")}
        >
          <FaHeart className="icon" /> Liked Datasets
        </button>
        <button
          className={`tab-btn ${activeTab === "recent" ? "active" : ""}`}
          onClick={() => setActiveTab("recent")}
        >
          <FaEye className="icon" /> Recently Viewed
        </button>
      </div>
      {/* Content area that displays datasets for the active tab */}
      <div className="tab-content-scroll">
        {datasets[activeTab].length === 0 ? (
          <p className="no-datasets-text">No datasets found.</p>
        ) : (
          datasets[activeTab].map((ds) => (
            <Link
              to={`/dataset/${encodeURIComponent(ds.title)}`}
              key={ds.title}
              className="dataset-card"
              style={{ cursor: "pointer", textDecoration: "none" }}
            >
              {/* Dataset preview with title and metadata */}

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
  );
}
