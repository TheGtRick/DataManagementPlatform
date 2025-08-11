// Import necessary components and styles
import { useState, useEffect } from "react";
import FilterDropdown from "../components/FilterDropdown";
import ModalitiesFilter from "../components/ModalitiesFilter";
import SizeSlider from "../components/SizeSlider";
import DatasetList from "../components/DatasetList";
import { FaUpload } from "react-icons/fa";
import "./datasets.css";
import UploadModal from "../components/UploadModal";
import Topbar from "../components/Topbar";
import TagSearch from "../components/TagSearch";
import TagDisplay from "../components/TagDisplay";

export default function Datasets() {
  // State to manage filters and dataset list
  const [selectedModality, setSelectedModality] = useState("all"); // Selected data type
  const [sizeRange, setSizeRange] = useState(300);
  const [isUploadOpen, setIsUploadOpen] = useState(false); // Upload modal visibility
  const [datasets, setDatasets] = useState([]); // Fetched datasets
  const [sortOption, setSortOption] = useState(""); // Sorting option
  // Automatically fetch dataset list every 3 seconds
  useEffect(() => {
    const fetchDatasets = () => {
      fetch("http://192.168.64.112/api/datasets/")
        .then((res) => res.json())
        .then((data) => setDatasets(data))
        .catch((err) => console.error("Failed to fetch datasets:", err));
    };

    fetchDatasets();
    const interval = setInterval(fetchDatasets, 3000);
    return () => clearInterval(interval);
  }, []);
  // Filter and tag handling
  const handleFilter = (modality) => {
    setSelectedModality(modality);
  };

  const handleSizeChange = (value) => {
    setSizeRange(value);
  };

  const [selectedTags, setSelectedTags] = useState([]);
  const handleTagSearch = (tags) => {
    setSelectedTags(tags);
  };

  const handleRemoveTag = (indexToRemove) => {
    const newTags = selectedTags.filter((_, index) => index !== indexToRemove);
    setSelectedTags(newTags);
  };

  const handleSortChange = (sort) => {
    setSortOption(sort);
  };

  const handleUpload = () => {
    setIsUploadOpen(false);
  };
  // Filter and sort datasets based on selected criteria
  const filteredDatasets = datasets
    .filter((dataset) => {
      const matchesModality =
        selectedModality === "all" ||
        dataset.dataset_type?.toLowerCase() === selectedModality;
      const matchesSize = parseFloat(dataset.size) <= sizeRange;
      const matchesTags =
        selectedTags.length === 0 ||
        selectedTags.every((tag) =>
          dataset.tags?.some((datasetTag) =>
            datasetTag.toLowerCase().includes(tag.toLowerCase())
          )
        );
      return matchesModality && matchesSize && matchesTags;
    })
    .sort((a, b) => {
      switch (sortOption) {
        case "most_downloaded":
          return b.downloads - a.downloads;
        case "recently_created":
          return new Date(b.upload_date) - new Date(a.upload_date);
        case "most_viewed":
          return b.views - a.views;
        case "most_liked":
          return b.likes - a.likes;
        case "smallest_size":
          return a.size - b.size;
        case "largest_size":
          return b.size - a.size;
        default:
          return 0;
      }
    });
  // Render the full dataset page UI
  return (
    <div className="datasets-page">
      <Topbar />
      <div className="datasets-top-section">
        <div className="left-section">
          <ModalitiesFilter onModalitySelect={handleFilter} />
        </div>
        <div className="right-section">
          <SizeSlider onSizeChange={handleSizeChange} value={sizeRange} />
          <TagSearch onTagSearch={handleTagSearch} />
          <div className="upload-filter-row">
            <FilterDropdown onFilterChange={handleSortChange} />
            <button
              className="upload-btn"
              onClick={() => setIsUploadOpen(true)}
            >
              <FaUpload className="upload-icon" />
              Upload
            </button>
          </div>
        </div>
      </div>
      {/* Upload modal */}
      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUpload={handleUpload}
      />
      {/* Display selected tags */}
      <TagDisplay tags={selectedTags} onRemoveTag={handleRemoveTag} />
      <DatasetList datasets={filteredDatasets} />
    </div>
  );
}
