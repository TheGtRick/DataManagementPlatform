import { useState, useEffect, useRef } from "react";
import "./UploadModal.css";
import { useNavigate } from "react-router-dom";
import { FaUpload } from "react-icons/fa";
// UploadModal handles dataset file uploads with metadata
export default function UploadModal({ isOpen, onClose }) {
  // Form input states
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState("");
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const fileInputRef = useRef(null);
  // Reset errors/success when modal opens
  useEffect(() => {
    if (isOpen) {
      setError("");
      setSuccess("");
    }
  }, [isOpen]);
  // Add dropped files to selection
  const handleFileDrop = (e) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    setSelectedFiles((prev) => [...prev, ...files]);
  };
  // Handle new tag input with Enter key
  const handleTagInput = (e) => {
    if (e.key === "Enter" && tagInput.trim()) {
      e.preventDefault();
      setTags([...tags, tagInput.trim()]);
      setTagInput("");
    }
  };
  // Remove a tag from the list
  const removeTag = (indexToRemove) => {
    setTags(tags.filter((_, index) => index !== indexToRemove));
  };
  // Handle file selection from file picker
  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    setSelectedFiles((prev) => [...prev, ...files]);
    e.target.value = null;
  };
  // Remove a selected file
  const handleRemoveFile = (indexToRemove) => {
    setSelectedFiles((prevFiles) =>
      prevFiles.filter((_, index) => index !== indexToRemove)
    );
  };
  // Submit the form and upload data to backend
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (selectedFiles.length === 0) {
      setError("Please select at least one file.");
      return;
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    formData.append("tags", JSON.stringify(tags));
    selectedFiles.forEach((file) => formData.append("files", file));
    const token = localStorage.getItem("access_token");

    try {
      const response = await fetch(
        "http://192.168.64.112/api/upload-dataset/",
        {
          method: "POST",
          headers: { token },
          body: formData,
        }
      );
      // Redirect to login if unauthorized
      if (response.status === 401) {
        localStorage.clear();
        navigate("/login");
        return;
      }
      // Show success message and reset form
      if (response.ok) {
        setSuccess("Dataset uploaded successfully!");
        setTitle("");
        setDescription("");
        setTags([]);
        setSelectedFiles([]);
        setTimeout(() => onClose(), 1000);
      } else {
        const errorData = await response.json();
        setError(errorData.error || "Failed to upload dataset.");
      }
    } catch (err) {
      console.error("Upload error:", err);
      setError("Something went wrong. Please try again.");
    }
  };
  // Open file picker when clicking on drop area
  const handleClickDropArea = () => {
    fileInputRef.current.click();
  };
  // Cancel upload and reset modal state
  const handleCancel = () => {
    setSelectedFiles([]);
    onClose();
  };
  // Close modal if clicking outside modal content
  const handleOverlayClick = (e) => {
    if (e.target.className === "modal-overlay") {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal-content">
        <h2>Upload a Dataset</h2>
        <form className="upload-form" onSubmit={handleSubmit}>
          <div className="form-container">
            <div className="left-column">
              <div className="form-group">
                <input
                  type="text"
                  placeholder="Dataset Title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <textarea
                  placeholder="Dataset Description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows="3"
                  required
                />
              </div>
              <div className="form-group">
                <div className="tags-input-container">
                  <div className="tags-container">
                    {tags.map((tag, index) => (
                      <span key={index} className="tag">
                        {tag}
                        <button type="button" onClick={() => removeTag(index)}>
                          &times;
                        </button>
                      </span>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="Add tags (press Enter)"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagInput}
                  />
                </div>
              </div>
            </div>

            <div className="right-column">
              <div
                className="drop-area"
                onClick={handleClickDropArea}
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleFileDrop}
              >
                <p>Click or Drag & Drop files here</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  onChange={handleFileSelect}
                  style={{ display: "none" }}
                />
              </div>
            </div>
          </div>
          {/* Preview selected files with option to remove */}
          {selectedFiles.length > 0 && (
            <div className="file-previews full-width-previews">
              {selectedFiles.map((file, index) => (
                <div
                  key={index}
                  className="file-preview-button removable"
                  title="Click to remove"
                  onClick={() => handleRemoveFile(index)}
                >
                  {file.name}
                </div>
              ))}
            </div>
          )}
          {/* Show error or success message */}
          {error && <p style={{ color: "red" }}>{error}</p>}
          {success && <p style={{ color: "green" }}>{success}</p>}
          <div className="modal-buttons">
            <button type="button" className="cancel-btn" onClick={handleCancel}>
              Cancel
            </button>
            <button type="submit" className="upload-btn">
              <FaUpload className="upload-icon" />
              Upload
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
