import { useState } from "react";
import "./SizeSlider.css";

export default function SizeSlider({ onSizeChange }) {
  const [size, setSize] = useState(300); // Default value: max 300 MB

  // Called when the slider is moved
  const handleChange = (e) => {
    const newSize = parseInt(e.target.value, 10);
    setSize(newSize); // Update internal state
    onSizeChange(newSize); // Notify parent component
  };

  return (
    <div className="size-slider-container">
      {/* Label showing the selected size */}
      <label htmlFor="size-slider">Filter by Size (Max {size} MB)</label>
      {/* Range slider with dynamic background */}
      <input
        type="range"
        id="size-slider"
        min="0"
        max="300"
        step="1"
        value={size}
        onChange={handleChange}
        style={{
          background: `linear-gradient(to right, #3182B8 0%, #3182B8 ${
            size / 3
          }%, #ccc ${size / 3}%, #ccc 100%)`,
        }}
      />
    </div>
  );
}
