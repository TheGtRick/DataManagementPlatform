import React, { useState, useEffect } from "react";
import { FaDownload, FaAlignLeft } from "react-icons/fa";
import LikeComponent from "./LikeComponent";
import "./TextDetailContent.css";
import { useNavigate } from "react-router-dom";

export default function TextDetailContent({ dataset }) {
  const navigate = useNavigate();
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(dataset.likes || 0);
  const [previewTexts, setPreviewTexts] = useState([]);
  const [activeTextIndex, setActiveTextIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Text file fetching
  useEffect(() => {
    async function fetchFiles() {
      setLoading(true);
      try {
        const contents = [];
        for (const fileUrl of dataset.files) {
          const text = await fetch(fileUrl).then((r) => r.text());
          contents.push(text);
        }
        setPreviewTexts(contents);
        setError(null);
      } catch (err) {
        console.error(err);
        setError("Failed to load files.");
      }
      setLoading(false);
    }

    if (dataset && dataset.files && dataset.files.length > 0) {
      fetchFiles();
    } else {
      setLoading(false);
      setError("No files to preview.");
    }
  }, [dataset]);

  // Like status fetching
  useEffect(() => {
    async function fetchLikeStatus() {
      try {
        const token = localStorage.getItem("access_token");
        if (!token) return;

        const response = await fetch(
          `http://192.168.64.112/api/liked-datasets/`,
          {
            method: "GET",
            headers: { "Content-Type": "application/json", token: token },
          }
        );

        if (response.status === 401) {
          setLiked(false);
          return;
        }

        if (response.ok) {
          const likedDatasets = await response.json();
          const isLiked = likedDatasets.some(
            (ds) => ds.title === dataset.title
          );
          setLiked(isLiked);
        }
      } catch (err) {
        console.error("Failed to fetch like status", err);
      }
    }

    if (dataset && dataset.title) {
      fetchLikeStatus();
    }
  }, [dataset]);

  // Like toggle
  const toggleLike = async () => {
    try {
      const token = localStorage.getItem("access_token");
      if (!token) {
        alert("Please login to like this dataset.");
        return;
      }

      const response = await fetch(`http://192.168.64.112/api/like/`, {
        method: "POST",
        headers: { "Content-Type": "application/json", token: token },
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
      alert("Failed to toggle like due to network error.");
    }
  };

  // Download handler
  const handleDownload = async () => {
    try {
      const token = localStorage.getItem("access_token");
      const response = await fetch(
        `http://192.168.64.112/api/download-dataset/${dataset.title}/`,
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
    } catch (err) {
      console.error("Download error:", err);
      alert("Error downloading dataset.");
    }
  };

  if (loading) return <div>Loading dataset preview...</div>;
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

          <div className="tabular-section sample-box text-mode">
            <h3>Sample Preview</h3>
            <div className="scrollable-text-content">
              <pre>{previewTexts && previewTexts[activeTextIndex]}</pre>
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

        <div className="tabular-right">
          <div className="metadata-box1">
            <h4>Metadata</h4>
            <table>
              <tbody>
                <tr>
                  <td style={{ paddingRight: "30px" }}>Number of Files:</td>
                  <td>
                    <strong>{dataset.files_count}</strong>
                  </td>
                </tr>
                <tr>
                  <td style={{ paddingRight: "30px" }}>Total Size:</td>
                  <td>
                    <strong>{dataset.size} MB</strong>
                  </td>
                </tr>
                <tr>
                  <td style={{ paddingRight: "30px" }}>Dataset Type:</td>
                  <td>
                    <strong>{dataset.dataset_type}</strong>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="dataexplorer-box">
            <h4>Data Explorer</h4>
            {previewTexts.length > 0 ? (
              previewTexts.map((_, index) => {
                const fileUrl = dataset.files[index];
                const parts = fileUrl.split("/");
                const fileName = parts[parts.length - 1] || `File ${index + 1}`;

                return (
                  <button
                    key={index}
                    className={`explorer-button ${
                      index === activeTextIndex ? "active" : ""
                    }`}
                    onClick={() => setActiveTextIndex(index)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <FaAlignLeft />
                    {fileName}
                  </button>
                );
              })
            ) : (
              <p>No files available.</p>
            )}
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
