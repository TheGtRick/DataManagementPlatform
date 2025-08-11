import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Topbar from "../components/Topbar";
import { FaUpload } from "react-icons/fa";
import "./EditDataset.css";
// Main component for editing a dataset
export default function EditDataset() {
  const { title } = useParams(); // Extract dataset title from URL
  const navigate = useNavigate();

  const fileInputRef = useRef(null);
  // State to manage form data, existing and new files, and tags
  const [originalData, setOriginalData] = useState(null);
  const [tempTags, setTempTags] = useState([]);
  const [inputTag, setInputTag] = useState("");
  const [existingFiles, setExistingFiles] = useState([]);
  const [deletedFiles, setDeletedFiles] = useState([]);
  const [addedFiles, setAddedFiles] = useState([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
  });
  // Fetch existing dataset info on component mount
  useEffect(() => {
    fetch(
      `http://192.168.64.112/api/dataset-details/${encodeURIComponent(title)}/`
    )
      .then((res) => res.json())
      .then((data) => {
        const dataset = data.dataset;
        setOriginalData(dataset);
        setFormData({
          title: dataset.title,
          description: dataset.description,
        });
        setTempTags(dataset.tags || []);
        setExistingFiles(dataset.files || []);
      });
  }, [title]);
  // Update form field
  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };
  // Add a tag (on Enter key press)
  const handleTagAdd = () => {
    const newTag = inputTag.trim();
    if (newTag && !tempTags.includes(newTag)) {
      setTempTags([...tempTags, newTag]);
      setInputTag("");
    }
  };
  // Remove an existing tag
  const handleTagRemove = (tag) => {
    setTempTags(tempTags.filter((t) => t !== tag));
  };
  // Remove an existing tag
  const handleFileDrop = (e) => {
    e.preventDefault();
    const droppedFiles = Array.from(e.dataTransfer.files);
    setAddedFiles([...addedFiles, ...droppedFiles]);
  };
  // Handle file selection via file dialog
  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files);
    setAddedFiles([...addedFiles, ...selected]);
    e.target.value = null;
  };
  // Remove a newly added file before saving
  const handleAddedFileRemove = (fileName) => {
    setAddedFiles(addedFiles.filter((f) => f.name !== fileName));
  };
  // Mark an existing file for deletion
  const handleFileRemove = (fileUrl) => {
    setDeletedFiles([...deletedFiles, fileUrl]);
    setExistingFiles(existingFiles.filter((f) => f !== fileUrl));
  };
  // Simulate click on hidden file input// Save all changes (title, description, tags, file changes)
  const handleClickDropArea = () => {
    fileInputRef.current.click();
  };
  // Save all changes (title, description, tags, file changes)
  const handleSave = async () => {
    const token = localStorage.getItem("access_token");
    const headers = { token };

    try {
      // Update metadata (title, description, tags)
      await fetch(
        `http://192.168.64.112/api/update-dataset/${encodeURIComponent(
          originalData.title
        )}/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...headers,
          },
          body: JSON.stringify({
            title: formData.title,
            description: formData.description,
            tags: tempTags,
          }),
        }
      );
      // Delete selected files
      if (deletedFiles.length > 0) {
        await fetch(
          `http://192.168.64.112/api/delete-files-dataset/${encodeURIComponent(
            originalData.title
          )}/`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...headers,
            },
            body: JSON.stringify({
              files: deletedFiles.map((url) => url.split("/").pop()),
            }),
          }
        );
      }
      // Upload newly added files
      if (addedFiles.length > 0) {
        const form = new FormData();
        form.append("title", originalData.title);
        addedFiles.forEach((file) => form.append("files", file));

        await fetch(
          `http://192.168.64.112/api/add-files-dataset/${encodeURIComponent(
            originalData.title
          )}/`,
          {
            method: "POST",
            headers: { token },
            body: form,
          }
        );
      }

      alert("Dataset updated successfully.");
      navigate(`/dataset/${encodeURIComponent(formData.title)}`);
    } catch (err) {
      console.error(err);
      alert("Failed to update dataset.");
    }
  };
  // Permanently delete the dataset
  const confirmDeleteDataset = async () => {
    const token = localStorage.getItem("access_token");
    const res = await fetch(
      `http://192.168.64.112/api/delete-dataset/${encodeURIComponent(
        originalData.title
      )}/`,
      {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          token,
        },
      }
    );

    if (res.ok) {
      alert("Dataset deleted.");
      navigate("/datasets");
    } else {
      alert("Failed to delete dataset.");
    }
  };
  // Reload the page to discard changes
  const handleDiscard = () => {
    window.location.reload();
  };

  return (
    <div className="eds-edit-page">
      <Topbar />
      <div className="eds-edit-container">
        <div className="eds-left-section">
          <label>Title</label>
          <input
            name="title"
            value={formData.title}
            onChange={handleInputChange}
            placeholder="example name of the dataset"
          />

          <label>Description</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleInputChange}
          />

          <div className="eds-tags-header">
            <label className="eds-tags-label">Tags</label>
            <input
              className="eds-tag-input"
              placeholder="Enter tag name"
              value={inputTag}
              onChange={(e) => setInputTag(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleTagAdd()}
            />
          </div>

          <div className="eds-tag-container">
            {tempTags.map((tag, index) => (
              <span key={index} className="eds-tag">
                #{tag}
                <button
                  className="eds-tag-remove"
                  onClick={() => handleTagRemove(tag)}
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <div className="eds-action-buttons">
            <button onClick={handleSave} className="eds-btn eds-primary">
              Save
            </button>
            <button
              onClick={() => setShowDeleteModal(true)}
              className="eds-btn eds-danger"
            >
              Delete
            </button>
            <button onClick={handleDiscard} className="eds-btn eds-secondary">
              Discard
            </button>
          </div>
        </div>

        <div className="eds-right-section">
          <label>Existing Files</label>
          <div className="eds-file-list">
            {existingFiles.map((fileUrl, i) => (
              <div key={i} className="eds-file-item">
                <span className="eds-file-name">
                  {fileUrl.split("/").pop()}
                </span>
                <button
                  className="eds-file-remove"
                  onClick={() => handleFileRemove(fileUrl)}
                  title="Remove file"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <label>Upload New Files</label>
          <div
            className="eds-file-drop"
            onClick={handleClickDropArea}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleFileDrop}
            style={{ cursor: "pointer" }}
            title="Click or drag & drop files to upload"
          >
            <FaUpload size={40} className="eds-upload-icon" />
            {addedFiles.length > 0 ? (
              addedFiles.map((file) => (
                <div key={file.name} className="eds-file-item">
                  {file.name}
                  <button
                    className="eds-file-remove"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAddedFileRemove(file.name);
                    }}
                    title="Remove file"
                  >
                    ×
                  </button>
                </div>
              ))
            ) : (
              <div className="eds-drop-content">
                <div className="eds-upload-text">
                  <div className="eds-upload-main">
                    Choose a file or drag it here.
                  </div>
                </div>
              </div>
            )}
            <input
              type="file"
              multiple
              ref={fileInputRef}
              onChange={handleFileSelect}
              style={{ display: "none" }}
            />
          </div>
        </div>
      </div>

      {showDeleteModal && (
        <div className="password-modal">
          <div className="password-modal-content">
            <h3>Are you sure you want to delete this dataset?</h3>
            <p className="modal-description">
              This action is irreversible. All files and data will be lost.
            </p>
            <div className="button-row-split modal-buttons">
              <button
                className="eds-btn eds-danger"
                onClick={confirmDeleteDataset}
              >
                Yes, Delete
              </button>
              <button
                className="eds-btn eds-secondary"
                onClick={() => setShowDeleteModal(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
