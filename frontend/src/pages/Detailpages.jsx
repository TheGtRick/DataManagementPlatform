// Import necessary React hooks and components
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Topbar from "../components/Topbar";
import TextDetailContent from "../components/details/TextDetailContent";
import MediaDetailContent from "../components/details/MediaDetailContent";
import AudioDetailContent from "../components/details/AudioDetailContent";
import TabularDetailContent from "../components/details/TabularDetailContent";

export default function DetailPages() {
  // Get the dataset title from the URL parameters
  const { title } = useParams();
  // Local state to store the dataset, loading and error status
  const [dataset, setDataset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // useEffect is used to fetch the dataset details from the API when the component is mounted
  useEffect(() => {
    const fetchDataset = () => {
      const token = localStorage.getItem("access_token");
      // Requête pour récupérer les détails du dataset en utilisant le titre dans l'URL
      fetch(
        `http://192.168.64.112/api/dataset-details/${encodeURIComponent(
          title
        )}/`,
        {
          method: "GET",
          headers: token ? { token: token } : {},
        }
      )
        .then((res) => {
          if (!res.ok) {
            throw new Error("Dataset not found");
          }
          return res.json();
        })
        .then((data) => {
          // Store the received dataset into local state
          setDataset(data.dataset);
        })
        .catch((err) => {
          console.error("Failed to fetch dataset:", err);
          setError("Dataset not found");
        })
        .finally(() => setLoading(false));
    };

    fetchDataset();
  }, [title]);
  // If still loading, show loading message
  if (loading) {
    return (
      <div className="detail-page">
        <Topbar />
        <p style={{ padding: "2rem" }}>Loading...</p>
      </div>
    );
  }
  // If an error occurred or dataset is not available, show error message
  if (error || !dataset) {
    return (
      <div className="detail-page">
        <Topbar />
        <p style={{ padding: "2rem", color: "red" }}>
          {error || "Dataset not found"}
        </p>
      </div>
    );
  }
  // Determine which component to display based on dataset type
  let DetailComponent;

  if (dataset.dataset_type === "Text") {
    DetailComponent = <TextDetailContent dataset={dataset} />;
  } else if (
    dataset.dataset_type === "Image" ||
    dataset.dataset_type === "Video"
  ) {
    DetailComponent = <MediaDetailContent dataset={dataset} />;
  } else if (dataset.dataset_type === "Audio") {
    DetailComponent = <AudioDetailContent dataset={dataset} />;
  } else if (dataset.dataset_type === "Tabular") {
    DetailComponent = <TabularDetailContent dataset={dataset} />;
  } else {
    // Unknown dataset type
    return (
      <div className="detail-page">
        <Topbar />
        <p style={{ padding: "2rem", color: "red" }}>
          Unsupported dataset type
        </p>
      </div>
    );
  }
  // Final render: show the Topbar and the appropriate detail componen
  return (
    <div className="detail-page">
      <Topbar />
      {DetailComponent}
    </div>
  );
}
