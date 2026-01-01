import React from "react";
import "./Header.css";

const Header: React.FC = () => {
  return (
    <header className="header">
      {/* Left side */}
      <div className="header-left">
        <span className="logo-text">ArchiFlow</span>
      </div>

      {/* Right side */}
      <div className="header-right">
        <button className="header-btn">Validation</button>
        <button className="header-btn">FAQ</button>
        <button className="header-btn primary">Chat with us</button>

        <div className="profile-circle">
          <span className="profile-text">PP</span>
        </div>
      </div>
    </header>
  );
};

export default Header;
