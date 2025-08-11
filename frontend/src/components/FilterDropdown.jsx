// src/components/FilterDropdown.jsx
import { useState } from 'react';
import './FilterDropdown.css';

// Functional component for dropdown filtering
export default function FilterDropdown({ onFilterChange }) {
  const [selectedFilter, setSelectedFilter] = useState('');

  const handleChange = (e) => {
    const value = e.target.value;
    setSelectedFilter(value);
    onFilterChange(value); // Pass the selected filter back to parent
  };

  return (
      // Dropdown container
    <div className="filter-dropdown-container">
      <select value={selectedFilter} onChange={handleChange} className="filter-dropdown-select">
        <option value="">Sort by...</option>
        <option value="most_downloaded">Most Downloaded</option>
        <option value="recently_created">Recently Created</option>
        <option value="most_viewed">Most Viewed</option>
        <option value="most_liked">Most Liked</option>
        <option value="smallest_size">Smallest Size</option>
        <option value="largest_size">Largest Size</option>
      </select>
    </div>
  );
}
