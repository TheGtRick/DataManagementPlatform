import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { FaSearch } from "react-icons/fa";
import "./SearchBar.css";

export default function SearchBar({ onSearch }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState({ datasets: [], users: [] });
  const [showDropdown, setShowDropdown] = useState(false);
  const debounceTimeout = useRef(null); // Timer for debouncing search input
  const containerRef = useRef(null); // Ref to detect outside click

  // Fetch search results from API based on input query
  const fetchSearchResults = async (text) => {
    if (!text.trim()) {
      setResults({ datasets: [], users: [] });
      setShowDropdown(false);
      return;
    }
    try {
      const response = await fetch("http://192.168.64.112/api/search/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!response.ok) throw new Error("Search failed");
      const data = await response.json();
      setResults(data); // Update results on successful fetch
      setShowDropdown(true); // Show the dropdown with results
    } catch (error) {
      console.error(error);
      setResults({ datasets: [], users: [] });
      setShowDropdown(false);
    }
  };
  // Handle input typing with debounce to avoid spamming the API
  const handleInputChange = (e) => {
    const text = e.target.value;
    setQuery(text);

    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);

    debounceTimeout.current = setTimeout(() => {
      fetchSearchResults(text);
    }, 300);
  };
  // Trigger immediate search on button click
  const handleSearchClick = () => {
    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    fetchSearchResults(query);
  };
  // Hide dropdown if user clicks outside of the search area
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div className="searchbar-wrapper" ref={containerRef}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSearchClick();
        }}
        className="searchbar-container"
      >
        <input
          type="text"
          placeholder="Search..."
          value={query}
          onChange={handleInputChange}
          className="searchbar-input"
          onFocus={() => {
            if (results.datasets.length || results.users.length)
              setShowDropdown(true);
          }}
        />
        <button type="submit" className="searchbar-button">
          <FaSearch />
        </button>
      </form>
      {/* Dropdown with results */}
      {showDropdown &&
        (results.datasets.length > 0 || results.users.length > 0) && (
          <div className="search-results-dropdown">
            {results.datasets.length > 0 && (
              <div className="results-section">
                <div className="section-title">Datasets</div>
                {results.datasets.map((dataset) => (
                  <Link
                    to={`/dataset/${encodeURIComponent(dataset.title)}`}
                    key={dataset.id}
                    className="result-item"
                    onClick={() => setShowDropdown(false)}
                    style={{ textDecoration: "none", color: "inherit" }}
                  >
                    {dataset.title}
                  </Link>
                ))}
              </div>
            )}
            {/* User results section */}
            {results.users.length > 0 && (
              <div className="results-section">
                <div className="section-title">Users</div>
                {results.users.map((user) => (
                  <Link
                    to={`/user/${encodeURIComponent(user.username)}`}
                    key={user.username}
                    className="result-item"
                    onClick={() => setShowDropdown(false)}
                    style={{ textDecoration: "none", color: "inherit" }}
                  >
                    {user.username}
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
    </div>
  );
}
