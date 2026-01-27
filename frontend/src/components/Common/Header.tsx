import React from "react";
import "./Header.css";

type HeaderProps = {
  onChatClick: () => void;
  onValidationClick: () => void;
};

const Header: React.FC<HeaderProps> = ({ onChatClick, onValidationClick }) => {
  return (
    <header className="header">
      <div className="header-left">
        <span className="logo-text">ArchiFlow</span>
      </div>

      <div className="header-right">
        {/* ✅ validation triggers popup */}
        <button className="header-btn" onClick={onValidationClick}>
          Validation
        </button>

        <button className="header-btn">FAQ</button>

        <button className="header-btn primary" onClick={onChatClick}>
          Chat with us
        </button>

        <div className="profile-circle">
          <span className="profile-text">PP</span>
        </div>
      </div>
    </header>
  );
};

export default Header;
