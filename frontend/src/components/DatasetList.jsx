// Importing required libraries and icons
import { Link } from "react-router-dom";
import {
  FaImage,
  FaAlignLeft,
  FaVolumeUp,
  FaPlayCircle,
  FaTable,
  FaHeart,
  FaDownload,
  FaEye
} from "react-icons/fa";
import moment from 'moment';
import "./DatasetList.css";
// Functional component to render a list of datasets
export default function DatasetList({ datasets }) {

  const getIcon = (type) => {
    switch (type) {
      case "Text":
        return <FaAlignLeft />;
      case "Image":
        return <FaImage />;
      case "Audio":
        return <FaVolumeUp />;
      case "Video":
        return <FaPlayCircle />;
      case "Tabular":
        return <FaTable />;
      default:
        return null;
    }
  };

  return (
      // Main container for the dataset list section
    <section className="dataset-list-section">
      <h2>Datasets</h2>
      {/* Container for all dataset cards */}
      <div className="dataset-list">
        {datasets.map((ds) => (
          <Link
            to={`/dataset/${encodeURIComponent(ds.title)}`}
            key={ds.title}
            className="dataset-card"
            style={{ cursor: "pointer", textDecoration: "none" }}>
              {/* Row containing the icon, title, and metadata */}
            <div className="dataset-row">
              
              {/* Section for the dataset icon and title */}
              <div className="dataset-title-icon">
                {getIcon(ds.dataset_type)}
                <h3 className="dataset-title">{ds.title}</h3>
              </div>
                {/* Metadata section: size, upload date, likes, downloads, views */}
              <div className="dataset-meta">
                <span>{ds.size} MB</span>
                <span>
                  Uploaded: {moment(ds.upload_date).format('MMM DD, YYYY')}
                </span>
                <span className="icon-meta">
                  <FaHeart /> {ds.likes}
                </span>
                <span className="icon-meta">
                  <FaDownload /> {ds.downloads}
                </span>
                <span className="icon-meta">
                  <FaEye /> {ds.views}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}