import React from "react";
import "./Header.css";

type HeaderProps = {
  onChatClick: () => void;
};

const Header: React.FC<HeaderProps> = ({ onChatClick }) => {
  return (
    <header className="header">
      <div className="header-left">
        <span className="logo-text">ArchiFlow</span>
      </div>

      <div className="header-right">
        <button className="header-btn">Validation</button>
        <button className="header-btn">FAQ</button>

        {/* 👇 THIS BUTTON OPENS CHAT */}
        <button
          className="header-btn primary"
          onClick={onChatClick}
        >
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
