import "./ModalitiesFilter.css";
import {
  FaImage,
  FaPlay,
  FaVolumeUp,
  FaTable,
  FaAlignLeft,
  FaFileAlt,
} from "react-icons/fa";

// Component for selecting dataset modalities (text, image, video, etc.)
export default function ModalitiesFilter({ onModalitySelect }) {
  // Define available modalities with icons and values
  const modalities = [
    { label: "Text", value: "text", icon: <FaAlignLeft /> },
    { label: "Image", value: "image", icon: <FaImage /> },
    { label: "Video", value: "video", icon: <FaPlay /> },
    { label: "Audio", value: "audio", icon: <FaVolumeUp /> },
    { label: "Tabular", value: "tabular", icon: <FaTable /> },
    { label: "All", value: "all", icon: <FaFileAlt /> },
  ];

  return (
    // Main container for modality buttons
    <div className="modalities-container">
      <h3>Modalities</h3>
      <div className="modalities-grid">
        {modalities.map((modality, index) => (
          // Button for each modality with icon and label
          <button
            key={index}
            className="modality-button"
            onClick={() => onModalitySelect(modality.value)}
          >
            <span className="modality-icon">{modality.icon}</span>
            {modality.label}
          </button>
        ))}
      </div>
    </div>
  );
}
