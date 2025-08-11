import React, { useState, useEffect } from "react";
import { FaDownload } from "react-icons/fa";
import LikeComponent from "./LikeComponent";
import { useNavigate } from "react-router-dom";
// This component displays media datasets such as images or videos
export default function MediaDetailContent({ dataset }) {
  const navigate = useNavigate();
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(dataset?.likes || 0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Helper to extract filename from URL
  function getFileName(url) {
    try {
      const parts = url.split("/");
      return parts[parts.length - 1] || "Unknown file";
    } catch {
      return "Unknown file";
    }
  }

  // Fetch liked status from backend
  useEffect(() => {
    async function fetchLikeStatus() {
      try {
        const token = localStorage.getItem("access_token");
        if (!token) {
          setLiked(false);
          setLoading(false);
          return;
        }

        const response = await fetch(
          `http://192.168.64.112/api/liked-datasets/`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              token: token,
            },
          }
        );

        if (response.status === 401) {
          setLiked(false);
          setLoading(false);
          return;
        }

        if (response.ok) {
          const likedDatasets = await response.json();
          const isLiked = likedDatasets.some(
            (ds) => ds.title === dataset.title
          );
          setLiked(isLiked);
          setLoading(false);
        } else {
          setError("Failed to fetch like status.");
          setLoading(false);
        }
      } catch (err) {
        setError("Error fetching like status.");
        setLoading(false);
        console.error(err);
      }
    }

    if (dataset && dataset.title) {
      fetchLikeStatus();
    } else {
      setLoading(false);
    }
  }, [dataset]);

  // Toggle like status, update backend
  const toggleLike = async () => {
    try {
      const token = localStorage.getItem("access_token");
      if (!token) {
        alert("Please login to like this dataset.");
        return;
      }

      const response = await fetch(`http://192.168.64.112/api/like/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          token: token,
        },
        body: JSON.stringify({ title: dataset.title }),
      });

      if (response.status === 401) {
        alert("Please login to like this dataset.");
        return;
      }

      if (response.ok) {
        setLiked((prevLiked) => {
          setLikeCount((prevCount) =>
            prevLiked ? prevCount - 1 : prevCount + 1
          );
          return !prevLiked;
        });
      } else {
        const errorData = await response.json();
        alert(errorData.error || "Failed to toggle like.");
      }
    } catch (err) {
      console.error("Failed to toggle like:", err);
      alert("Network error while toggling like.");
    }
  };

  // Download all files as zip from backend
  const handleDownload = async () => {
    try {
      const token = localStorage.getItem("access_token");
      const response = await fetch(
        `http://192.168.64.112/api/download-dataset/${encodeURIComponent(
          dataset.title
        )}/`,
        {
          method: "GET",
          headers: { token: token },
        }
      );

      if (!response.ok) {
        alert("Failed to download dataset.");
        return;
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${dataset.title}.zip`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Download error:", err);
      alert("Error downloading dataset.");
    }
  };

  if (loading) return <div>Loading dataset...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className="tabular-detail-container">
      {/* Header */}
      <div className="tabular-header">
        <div className="tabular-title">
          <h1>{dataset.title}</h1>
          <LikeComponent
            liked={liked}
            toggleLike={toggleLike}
            likeCount={likeCount}
          />
        </div>
        <span>
          Uploaded by: {dataset.owner} • Date:{" "}
          {dataset.upload_date
            ? new Date(dataset.upload_date).toLocaleDateString()
            : "Unknown"}
        </span>
      </div>

      {/* Body */}
      <div className="tabular-body">
        {/* Left side: Overview + Media Grid + Download button */}
        <div className="tabular-left">
          <div className="tabular-section overview-box">
            <h3>Overview</h3>
            <p>{dataset.description}</p>
          </div>

          <div className="tabular-section sample-box">
            <h3>Available Media Files</h3>
            <div className="media-preview-grid">
              {dataset.files && dataset.files.length > 0 ? (
                dataset.files.map((fileUrl, idx) => (
                  <div className="media-card" key={idx}>
                    {fileUrl.match(/\.(jpeg|jpg|png|gif)$/i) ? (
                      <img
                        src={fileUrl}
                        alt={`Media ${idx + 1}`}
                        className="media-thumb"
                      />
                    ) : (
                      <video controls className="media-thumb">
                        <source src={fileUrl} type="video/mp4" />
                        Your browser does not support the video tag.
                      </video>
                    )}
                    <div className="media-name">{getFileName(fileUrl)}</div>
                  </div>
                ))
              ) : (
                <p>No media files available.</p>
              )}
            </div>
          </div>

          <div className="detail-buttons-row">
            <button className="detail-btn-download" onClick={handleDownload}>
              <FaDownload style={{ marginRight: "8px" }} /> Download
            </button>
            {dataset.is_owner && (
              <button
                className="detail-btn-edit"
                onClick={() =>
                  navigate(`/edit-dataset/${encodeURIComponent(dataset.title)}`)
                }>
                Edit
              </button>
            )}
          </div>
        </div>

        {/* Right side: Metadata and Downloads */}
        <div className="tabular-right">
          <div className="metadata-box1">
            <h4>Metadata</h4>
            <table>
              <tbody>
                <tr>
                  <td>Number of Files:</td>
                  <td>
                    <strong>{dataset.files_count}</strong>
                  </td>
                </tr>
                <tr>
                  <td>Total Size:</td>
                  <td>
                    <strong>{dataset.size} MB</strong>
                  </td>
                </tr>
                <tr>
                  <td>Dataset Type:</td>
                  <td>
                    <strong>{dataset.dataset_type}</strong>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="tags-box">
            <h4>Tags</h4>
            {dataset.tags && dataset.tags.length > 0 ? (
              dataset.tags.map((tag, index) => (
                <span className="tag" key={index}>
                  {tag}
                </span>
              ))
            ) : (
              <p>No tags available.</p>
            )}
          </div>

          <div className="downloads-box">
            <div className="download-label">Downloads</div>
            <div className="download-count">{dataset.downloads}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
