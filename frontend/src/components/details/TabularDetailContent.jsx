import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FaDownload, FaTable } from "react-icons/fa";
import LikeComponent from "./LikeComponent";
import Visualization from "./Visualization";
import Papa from "papaparse";
import "./TabularDetailContent.css";

export default function TabularDetailContent({ dataset }) {
  const navigate = useNavigate();
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(dataset.likes || 0);
  const [previewTables, setPreviewTables] = useState([]);
  const [activeTableIndex, setActiveTableIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [rowLimit, setRowLimit] = useState(10);
  const [sortColumn, setSortColumn] = useState("");
  const [sortOrder, setSortOrder] = useState("asc");

  // CSV parsing
  useEffect(() => {
    async function parseFiles() {
      setLoading(true);
      try {
        const tables = [];
        for (const fileUrl of dataset.files) {
          const csvText = await fetch(fileUrl).then((r) => r.text());
          const parsed = Papa.parse(csvText, { header: true });
          if (parsed && parsed.meta && parsed.meta.fields && parsed.data) {
            tables.push({
              headers: parsed.meta.fields,
              rows: parsed.data.map((row) =>
                parsed.meta.fields.map((f) => row[f])
              ),
            });
          }
        }
        setPreviewTables(tables);
        setError(null);
      } catch (err) {
        setError("Failed to parse files.");
        console.error(err);
      }
      setLoading(false);
    }

    if (dataset?.files?.length > 0) {
      parseFiles();
    } else {
      setLoading(false);
      setError("No files to preview.");
    }
  }, [dataset]);

  // Like check
  useEffect(() => {
    async function fetchLikeStatus() {
      try {
        const token = localStorage.getItem("access_token");
        if (!token) return;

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
    if (dataset?.title) {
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
      alert("Failed to toggle like due to network error.");
    }
  };

  const handleFileDownload = async (fileUrl) => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      alert("You must be logged in to download files.");
      navigate("/login");
      return;
    }
  
    try {
      const authCheck = await fetch("http://192.168.64.112/api/auth-check/", {
        method: "GET",
        headers: { token },
      });
  
      if (authCheck.status === 401) {
        localStorage.clear();
        alert("Session expired. Please log in again.");
        navigate("/login");
        return;
      }
  
      const parts = fileUrl.split("/");
      const fileName = parts[parts.length - 1] || "file.csv";
  
      const link = document.createElement("a");
      link.href = fileUrl;
      link.setAttribute("download", fileName);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Download error:", err);
      alert("Error downloading dataset.");
    }
  };  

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

      if (response.status === 401) {
        localStorage.clear();
        alert("Session expired. Please log in again.");
        navigate("/login");
        return;
      }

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

  const activeTable = previewTables[activeTableIndex];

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
            <div className="sample-header">
              <h3>Sample Preview</h3>
              <div className="filters-inline">
                <select
                  className="filter-dropdown-select"
                  value={rowLimit}
                  onChange={(e) =>
                    setRowLimit(
                      e.target.value === "All" ? "All" : Number(e.target.value)
                    )
                  }
                >
                  {[10, 50, 100, 500, 1000, 2000, "All"].map((option) => (
                    <option key={option} value={option}>
                      {option === "All" ? "All Rows" : `Show ${option}`}
                    </option>
                  ))}
                </select>

                {activeTable?.headers && (
                  <>
                    <select
                      className="filter-dropdown-select"
                      value={sortColumn}
                      onChange={(e) => setSortColumn(e.target.value)}
                    >
                      <option value="">Sort by Column</option>
                      {activeTable.headers.map((header) => (
                        <option key={header} value={header}>
                          {header}
                        </option>
                      ))}
                    </select>

                    <select
                      className="filter-dropdown-select"
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value)}
                    >
                      <option value="asc">Asc</option>
                      <option value="desc">Desc</option>
                    </select>
                  </>
                )}

                <button
                  className="tabular-download-btn"
                  onClick={() => handleFileDownload(dataset.files[activeTableIndex])}>
                  <FaDownload style={{ marginRight: "8px" }} /> Download
                </button>
              </div>
            </div>

            {activeTable ? (
              <div className="table-preview" style={{ overflowX: "auto" }}>
                <table>
                  <thead>
                    <tr>
                      {activeTable.headers.map((col, i) => (
                        <th key={i}>{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...activeTable.rows]
                      .sort((a, b) => {
                        if (!sortColumn) return 0;
                        const aValue =
                          a[activeTable.headers.indexOf(sortColumn)];
                        const bValue =
                          b[activeTable.headers.indexOf(sortColumn)];
                        if (aValue === bValue) return 0;
                        return sortOrder === "asc"
                          ? aValue > bValue
                            ? 1
                            : -1
                          : aValue < bValue
                          ? 1
                          : -1;
                      })
                      .slice(
                        0,
                        rowLimit === "All" ? activeTable.rows.length : rowLimit
                      )
                      .map((row, i) => (
                        <tr key={i}>
                          {row.map((cell, j) => (
                            <td key={j}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>No preview available.</p>
            )}
          </div>

          <div className="tabular-section overview-box">
            <Visualization
              headers={activeTable?.headers || []}
              rows={activeTable?.rows || []}
            />
          </div>
          <div className="detail-buttons-row">
            <button className="detail-btn-download" onClick={handleDownload}>
              <FaDownload style={{ marginRight: "8px" }} /> Download All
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
            {previewTables.length > 0 ? (
              previewTables.map((_, index) => {
                const fileUrl = dataset.files[index];
                const parts = fileUrl.split("/");
                const fileName = parts[parts.length - 1] || `File ${index + 1}`;

                return (
                  <button
                    key={index}
                    className={`explorer-button ${
                      index === activeTableIndex ? "active" : ""
                    }`}
                    onClick={() => setActiveTableIndex(index)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <FaTable />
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