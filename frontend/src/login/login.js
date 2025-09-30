import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './LoginForm.css';
// import Logo from '../assets/logo.svg'; // Ensure this path is correct
import Footer from '../footer/footer'; // Create this component for the footer
import Header from "../header/header";
import FullPageLoader from '../component/FullPageLoader';

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const loginPayload = {
      Email: email,
      Password: password,
    };

    try {
      const response = await fetch('https://bmeflex.com/Backend/api/public/api/Login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(loginPayload),
      });

      const data = await response.json();

      if (data.message === "Email or Password has a problem") {
        throw new Error(data.message);
      }
      if (data.message === "Login Success") {
        localStorage.setItem('userToken', data.token);
        sessionStorage.setItem('userId', loginPayload.Email || 'unknown');

        // Pass data to upload page using state
        navigate("/upload", { state: { userData: data } });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href =
      "https://accounts.google.com/o/oauth2/v2/auth?client_id=YOUR_CLIENT_ID&redirect_uri=YOUR_REDIRECT_URI&response_type=token&scope=email profile";
  };

  return (
    <div className="login-page-bg" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {loading && <FullPageLoader message={"Loggin."} />}
      <Header />

      <div className="login-wrap">
        <div className="login-main">
          {/* LEFT: Login card */}
          <div className="login-card">
            <h2 className="login-heading">LOGIN</h2>

            <form onSubmit={handleLogin} className="login-form">
              <label htmlFor="email" className="login-label">Email</label>
              <input
                type="email"
                id="email"
                className="login-input"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />

              <label htmlFor="password" className="login-label">Password</label>
              <input
                type="password"
                id="password"
                className="login-input"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />

              <button type="submit" className="login-btn" disabled={loading}>
                {loading ? "Continue..." : "Continue with Email"}
              </button>

              <div className="login-divider">
                <span className="divider-line"></span>
                <span className="divider-text">OR</span>
                <span className="divider-line"></span>
              </div>

              <button type="button" className="oauth-btn google-btn" onClick={handleGoogleLogin}>
                <svg className="google-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.72 1.22 9.22 3.6l6.9-6.9C35.9 2.1 30.4 0 24 0 14.7 0 6.7 5.3 2.7 13l8.7 6.7C13.2 14 18.2 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-2.8-.4-4H24v8h12.8c-.6 3-2.4 5.5-5.1 7.2l7.8 6c4.6-4.2 7-10.4 7-17.2z" />
                  <path fill="#FBBC05" d="M11.4 28.3c-.6-1.8-.9-3.7-.9-5.8s.3-4 1-5.8L2.8 10c-1.8 3.6-2.8 7.6-2.8 12.5s1 8.9 2.8 12.5l8.6-6.7z" />
                  <path fill="#34A853" d="M24 48c6.4 0 11.8-2.1 15.7-5.8l-7.8-6c-2.1 1.4-4.8 2.3-7.9 2.3-5.8 0-10.8-4-12.6-9.4l-8.6 6.7C6.6 42.6 14.6 48 24 48z" />
                  <path fill="none" d="M0 0h48v48H0z" />
                </svg>
                <span>Continue with Google</span>
              </button>

              {error && <p className="error-message" role="alert">{error}</p>}
            </form>

            <div className="login-terms">
              Beim hochladen der Dateien stimmen sie den <a href="#">Allgemeinen Geschäftsbedingungen</a> von Prospector zu.
            </div>
          </div>

          {/* RIGHT: Privacy panel (scrollable) */}
          <aside className="login-info-card" aria-label="Google Datenschutz-Hinweise">
            <div className="privacy-link">https://policies.google.com/privacy</div>
            <div className="privacy-text">
              <p className="privacy-highlight">
                Wenn Sie unsere Dienste nutzen, vertrauen Sie uns Ihre Daten an. Wir sind uns bewusst, dass dies eine große Verantwortung ist und setzen alles daran, Ihre Daten zu schützen und zu gewährleisten, dass Sie die Kontrolle darüber behalten.
              </p>
              <p>
                In dieser Datenschutzerklärung erfahren Sie, welche Daten von uns erhoben werden, welche Zwecke wir damit verfolgen und wie Sie Ihre Daten aktualisieren, verwalten, exportieren und löschen können.
              </p>
              <p>
                Wenn das Datenschutzrecht der Europäischen Union oder des Vereinigten Königreichs auf die Verarbeitung Ihrer Daten Anwendung findet, finden Sie unten im Abschnitt Anforderungen in Europa weitere Informationen zu Ihren Rechten sowie zur Einhaltung dieser Gesetze durch Google.
              </p>
              <h4>Privatsphärecheck</h4>
              <h4>Sie möchten Ihre Datenschutzeinstellungen ändern?</h4>
              <h4>Privatsphärecheck machen</h4>
              <p>
                Wirksam ab dem 1. Juli 2025 | Archivierte Versionen | PDF herunterladen
              </p>
              <p>
                Wir entwickeln eine Vielzahl von Diensten, die Millionen von Menschen Tag für Tag helfen, die Welt ganz neu zu entdecken und mit ihr zu interagieren. Zu unseren Diensten zählen:
              </p>
              <p>
                Google-Apps, -Websites und -Geräte, wie die Google-Suche, YouTube und Google Home, Plattformen wie der Chrome-Browser und das Android-Betriebssystem, Produkte, die in Apps und Websites von Drittanbietern integriert sind, wie Werbe- und Analyseprodukte und …
              </p>
              <p className="privacy-note">
                (Dieser Bereich ist scrollbar.)
              </p>
            </div>
          </aside>

        </div>
      </div>

      <Footer />
    </div>

  );
};

export default Login;