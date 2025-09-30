import React, { useState, useRef, useEffect } from "react";
import "./header.css";
import Logo from './Propspector_Navi-Logo_06.png';
import { useNavigate, useLocation } from "react-router-dom";

const Header = () => {
    const location = useLocation();
    const userData = location.state?.userData;
    const [showMenu, setShowMenu] = useState(false);
    const navigate = useNavigate();
    const menuRef = useRef(null);

    const handleLogout = async () => {
        const userEmail = sessionStorage.getItem("userId");
        if (!userEmail) return;
        try {
            const response = await fetch("https://bmeflex.com/Backend/api/public/api/Logout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ Email: userEmail }),
            });
            const data = await response.json();
            if (data.message === "Successfully Logout") {
                localStorage.removeItem("userToken");
                sessionStorage.removeItem("userId");
                navigate("/");
            }
        } catch (error) {}
    };

    useEffect(() => {
        if (!showMenu) return;
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target) &&
                !event.target.classList.contains("nav-menu-icon")) {
                setShowMenu(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [showMenu]);

    return (
        <header className="dashboard-header">
            <div className="header-content">
                <div className="header-left">
                    <img src={Logo} alt="Logo" className="header-logo" />
                </div>
                <div className="header-right">
                    <div className="nav-menu-icon" onClick={() => setShowMenu(!showMenu)}>
                        <span></span>
                        <span></span>
                        <span></span>
                    </div>
                </div>
            </div>
            {showMenu && (
                <div className="menu-popup" ref={menuRef}>
                    <h2 className="menu-title">NAVIGATION</h2>
                    <hr style={{ border: "none", margin: "0 0 18px 0" }} />
                    <div className="menu-options">
                        <span>Benachrichtigung: Aktiv</span>
                        <span>Zahlungsart: Paypal</span>
                        <span>Profil anpassen</span>
                        <span>Zahlungsart ändern</span>
                        <span>Mitgliedschaft ändern</span>
                        <button
                            className="nav-btn"
                            style={{
                                background: "#38aee6",
                                color: "#fff",
                                borderRadius: "24px",
                                padding: "12px 0",
                                border: "none",
                                fontSize: "1.1rem",
                                cursor: "pointer",
                                fontWeight: "bold",
                                marginTop: "18px",
                                width: "100%"
                            }}
                            onClick={handleLogout}
                        >
                            Logout
                        </button>
                    </div>
                    <div className="menu-user" style={{ marginTop: "18px" }}>
                        {userData?.FirstName && (
                            <span>Angemeldet als: <b>{userData.FirstName} {userData.LastName}</b></span>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
};

export default Header;