import React from "react";
import { FaTimes } from "react-icons/fa";
// Component to display selected tags with option to remove each
const SelectedTags = ({ tags, onRemoveTag }) => {
  if (tags.length === 0) return null; // No tags selected → render nothing

  return (
    <div className="selected-tags-container">
      <h3>Selected Tags:</h3>
      {/* Render list of tags with remove button */}
      <div className="selected-tags-list">
        {tags.map((tag, index) => (
          <span key={index} className="tag">
            {tag}
            {/* Button to remove the tag from the list */}
            <button onClick={() => onRemoveTag(index)}>
              <FaTimes size={20} color="white" />
            </button>
          </span>
        ))}
      </div>
    </div>
  );
};

export default SelectedTags;
