// Component for displaying detailed information about an audio dataset
import React, { useState, useEffect } from "react";
import { FaDownload, FaPlayCircle } from "react-icons/fa";
import LikeComponent from "./LikeComponent";
import "./AudioDetailContent.css";
import { useNavigate } from "react-router-dom";

export default function AudioDetailContent({ dataset }) {
  const navigate = useNavigate();
  // State variables for like status, like count, loading, and error handling
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(dataset?.likes || 0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Helper to extract the file name from a full URL
  function getFileName(url) {
    try {
      const parts = url.split("/");
      return parts[parts.length - 1] || "Unknown audio";
    } catch {
      return "Unknown audio";
    }
  }
  // Check if current user has already liked the dataset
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
  // Toggle like or unlike the dataset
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
  // Trigger download of the full dataset as ZIP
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
      // Convert response to downloadable file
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
  // Conditional loading/error rendering
  if (loading) return <div>Loading dataset...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className="tabular-detail-container">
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

      <div className="tabular-body">
        <div className="tabular-left">
          <div className="tabular-section overview-box">
            <h3>Overview</h3>
            <p>{dataset.description}</p>
          </div>

          <div className="tabular-section sample-box">
            <h3>Available Audio Files</h3>
            <div className="media-preview-grid">
              {dataset.files && dataset.files.length > 0 ? (
                dataset.files.map((fileUrl, idx) => (
                  <div className="media-card horizontal" key={idx}>
                    <div className="audio-info-with-icon">
                      <div className="audio-icons">
                        {/* <FaPlayCircle className="play-icon" /> */}
                        <div className="pulse-dot" />
                      </div>
                      <div className="audio-info">
                        <div className="media-name">{getFileName(fileUrl)}</div>
                      </div>
                    </div>
                    <audio controls className="media-player">
                      <source src={fileUrl} type="audio/mp3" />
                      Your browser does not support the audio element.
                    </audio>
                    {/* Direct download link for individual file */}
                    <a
                      href={fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      title="Download audio"
                      style={{ marginLeft: "8px", color: "#1e2a45" }}
                    >
                      <FaDownload />
                    </a>
                  </div>
                ))
              ) : (
                <p>No audio files available.</p>
              )}
            </div>
          </div>
          {/* Global download and edit buttons */}
          <div className="detail-buttons-row">
            <button className="detail-btn-download" onClick={handleDownload}>
              <FaDownload style={{ marginRight: "8px" }} /> Download
            </button>
            {dataset.is_owner && (
              <button
                className="detail-btn-edit"
                onClick={() =>
                  navigate(`/edit-dataset/${encodeURIComponent(dataset.title)}`)
                }
              >
                Edit
              </button>
            )}
          </div>
        </div>

        <div className="tabular-right">
          {/* Metadata section */}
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
          {/* Tags associated with the dataset */}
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
          {/* Download statistics */}
          <div className="downloads-box">
            <div className="download-label">Downloads</div>
            <div className="download-count">{dataset.downloads}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
