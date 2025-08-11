import "./Topbar.css";
import { useContext } from "react";
import SearchBar from "./SearchBar";
import defaultAvatar from "/Images/user.png";
import { Link } from "react-router-dom";
import { UserContext } from "../contexts/UserContext";
// Topbar component displayed at the top of the application
export default function Topbar({ showSearchBar = true }) {
  const { user } = useContext(UserContext); // Access the logged-in user's information

  return (
    <header className="topbar">
      {/* Left section with the logo */}
      <div className="topbar-left">
        <img src="/Images/Logo2.svg" alt="Logo" className="topbar-logo" />
      </div>
      {/* Center section with the search bar (only if showSearchBar is true) */}
      {showSearchBar && (
        <div className="topbar-center">
          <SearchBar />
        </div>
      )}
      {/* Right section with navigation links and user avatar */}
      <div className="topbar-right">
        <Link
          to={"/datasets"}
          className="topbar-btn"
          style={{ cursor: "pointer", textDecoration: "none" }}
        >
          Datasets
        </Link>
        {/* Link to profile page with user avatar */}
        <Link
          to={"/profile"}
          className="topbar-icon"
          style={{ cursor: "pointer", textDecoration: "none" }}
        >
          <img
            src={user.profilePic || defaultAvatar}
            alt="Profile"
            className="topbar-avatar"
          />
        </Link>
      </div>
    </header>
  );
}
