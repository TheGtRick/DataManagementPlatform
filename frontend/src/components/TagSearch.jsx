import { useState } from "react";
import "./TagSearch.css";
// This component provides an input field for entering tags to search datasets
const TagSearch = ({ onTagSearch }) => {
  const [tags, setTags] = useState([]); // State to store the list of entered tags
  const [inputValue, setInputValue] = useState(""); // Current input value

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && inputValue.trim()) {
      // Prevent duplicate tags
      if (!tags.includes(inputValue.trim())) {
        const newTags = [...tags, inputValue.trim()];
        setTags(newTags);
        onTagSearch(newTags); // Send updated tags to parent component
      }
      setInputValue("");
    }
  };

  return (
    <div className="tag-search-container">
      <div className="tag-input-wrapper">
        {/* Input for entering tag search terms */}
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search by tags..."
          className="tag-input"
        />
      </div>
    </div>
  );
};

export default TagSearch;
