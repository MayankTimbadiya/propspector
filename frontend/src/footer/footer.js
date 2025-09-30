import React from "react";
import "./footer.css";
const Footer = () => (
    <footer className="login-footer">
        <div className="footer-stats">
            <span className="footer-docs">
                300.154<br /><span>bisher hochgeladene Dokumente</span>
            </span>
            <span className="footer-docs">
                155.255<br /><span>geprüfte Dokumente</span>
            </span>
            <span className="footer-docs">
                204.154<br /><span>geprüfte Bewertungen</span>
            </span>
            <span className="footer-rating">
                4.8 <span className="stars">★★★★★</span> (680 519 Stimmen)<br />
                <span>Durchschnittliche Benutzerbewertung</span>
            </span>
        </div>
        <div className="footer-chat">
            <div className="chat-circle-clip" tabIndex={0}>
                <span className="chat-circle-text">CHAT</span>
            </div>
            <div className="chat-bubble">
                Hallo!<br />Wie können wir Ihnen helfen?
            </div>
        </div>
    </footer>
);
export default Footer;