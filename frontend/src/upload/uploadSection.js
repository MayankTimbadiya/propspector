import React, { useState, useRef } from "react";
import Header from "../header/header";
import FullPageLoader from '../component/FullPageLoader';
import { LOCALSERVER_URL_UPLOAD } from "../settings";
import Footer from '../footer/footer';
import './UploadSectionNew.css';
import { useNavigate } from "react-router-dom";

const hardcodedFiles = [
    { id: 1, title: "Titel 1", date: "01.09.2025", status: "in Arbeit" },
    { id: 2, title: "Titel 2", date: "02.09.2025", status: "in Arbeit" },
    { id: 3, title: "Titel 3", date: "03.09.2025", status: "fertig" }
];

const hardcodedArchive = [
    { id: 4, title: "Titel 4", date: "04.09.2025", status: "archiviert" },
    { id: 5, title: "Titel 5", date: "05.09.2025", status: "archiviert" },
    { id: 6, title: "Titel 6", date: "06.09.2025", status: "archiviert" }
];

const UploadSection = () => {
    const [files, setFiles] = useState([]);
    const [dragActive, setDragActive] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [showUploadList, setShowUploadList] = useState(false);
    const [notification, setNotification] = useState("");
    const fileInputRef = useRef(null);
    const navigation = useNavigate();

    // Drag & Drop handlers
    const handleDragLeave = () => setDragActive(false);
    const handleDragOver = (e) => {
        e.preventDefault();
        setDragActive(true);
    };
    const handleDrop = (e) => {
        e.preventDefault();
        setDragActive(false);
        if (e.dataTransfer.files.length) {
            handleFiles(e.dataTransfer.files);
        }
    };

    // File selection handler
    const handleFiles = (selectedFiles) => {
        const fileArr = Array.from(selectedFiles);
        setFiles(prev => [...prev, ...fileArr]);
        setShowUploadList(true);
    };

    // File input change handler
    const handleFileChange = (e) => {
        if (e.target.files.length) {
            handleFiles(e.target.files);
        }
    };

    // Remove a file from the list
    const handleRemoveFile = (idx) => {
        const updated = files.filter((_, i) => i !== idx);
        setFiles(updated);
        if (updated.length === 0) setShowUploadList(false);
    };

    // Cancel upload
    const handleCancel = () => {
        setFiles([]);
        setShowUploadList(false);
        setError("");
        setNotification("");
    };

    // Upload handler
    const handleUpload = async () => {
        setLoading(true);
        const userId = sessionStorage.getItem("userId");
        if (!userId) {
            sessionStorage.clear();
            setError("User ID not found. Logging out in 5 seconds...");
            setTimeout(() => navigation("/"), 5000);
            setLoading(false);
            return;
        }
        if (!files || files.length === 0) {
            setError("Please select at least one file to upload.");
            setTimeout(() => setError(""), 5000);
            setLoading(false);
            return;
        }

        // Validate files
        const MAX_BYTES = 500 * 1024 * 1024; // 500 MB per file
        const ALLOWED_MIME = new Set([
            "image/jpeg", "image/png", "image/gif", "image/webp", "image/svg+xml",
            "application/pdf",
            "text/csv",
            "application/vnd.ms-excel",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "application/zip", "application/x-zip-compressed"
        ]);
        const valid = [];
        const issues = [];
        files.forEach((f) => {
            if (f.size > MAX_BYTES) {
                issues.push(`${f.name}: exceeds 500 MB`);
            } else if (!ALLOWED_MIME.has(f.type)) {
                issues.push(`${f.name}: type not allowed (${f.type || "unknown"})`);
            } else {
                valid.push(f);
            }
        });
        if (valid.length === 0) {
            setError(`No valid files to upload. ${issues.join(" | ")}`);
            setTimeout(() => setError(""), 5000);
            setLoading(false);
            return;
        }

        setNotification(`Uploading ${valid.length} file(s)...`);

        const formData = new FormData();
        formData.append("method", "upload-files");
        formData.append("userId", userId);
        valid.forEach((f) => formData.append("files[]", f));

        try {
            const response = await fetch(`${LOCALSERVER_URL_UPLOAD}`, {
                method: "POST",
                body: formData
            });
            const data = await response.json();
            if (data.error) throw new Error(data.error);

            const ok = Array.isArray(data.saved) ? data.saved.length : 0;
            const failed = Array.isArray(data.errors) ? data.errors.length : 0;

            setNotification(`Uploaded ${ok}/${valid.length} file(s). ${failed ? `(${failed} failed)` : ""}`);
            setFiles([]);
            setShowUploadList(false);
        } catch (err) {
            setError("Failed to upload files. Please try again.");
            setTimeout(() => setError(""), 5000);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="dashboard-container">
            {loading && <FullPageLoader message={"Process And Validate File."} />}
            <Header />
            <main className="dashboard-content upload-main-layout">
                {/* Upload / Queue Section (fixed-size card wrapper) */}
                <section className="upload-card">
                    {!showUploadList ? (
                        /* -------- Drag & Drop state -------- */
                        <div className="card-body">
                            <div
                                className={`drag-drop-area${dragActive ? " drag-active" : ""}`}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                                onClick={() => fileInputRef.current?.click()}
                                style={{ cursor: "pointer" }}
                                role="button"
                                aria-label="Dateien per Drag-and-Drop ablegen oder klicken zum Auswählen"
                            >
                                <div className="drag-drop-circle">
                                    <div className="drag-drop-icon">
                                        <svg width="80" height="80" viewBox="0 0 80 80" fill="none" aria-hidden="true">
                                            <path d="M40 15V55" stroke="#1a2b3b" strokeWidth="3" strokeLinecap="round" />
                                            <path d="M30 25L40 15L50 25" stroke="#1a2b3b" strokeWidth="3" strokeLinecap="round" />
                                            <rect x="20" y="55" width="40" height="10" rx="5" fill="#1a2b3b" />
                                        </svg>
                                    </div>
                                    <div className="drag-drop-title">DRAG AND DROP</div>
                                    <div className="drag-drop-subtitle">ziehen Sie Ihre Dateien per Drag-and-Drop</div>
                                    <div className="drag-drop-info">
                                        Laden Sie bis zu 500mb hoch<br />
                                        <span className="drag-drop-highlight">
                                            mehr als
                                            <svg style={{ verticalAlign: "middle", margin: "0 2px" }} width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                                                <polygon points="7,12 17,2 13,11 17,11 7,22 11,13 7,13" fill="#1a2b3b" />
                                            </svg>
                                            500mb hochladen
                                        </span>
                                    </div>
                                </div>

                                <input
                                    id="file-upload"
                                    type="file"
                                    multiple
                                    ref={fileInputRef}
                                    className="file-input-hidden"
                                    onChange={handleFileChange}  /* setShowUploadList(true) inside your handler */
                                />
                            </div>

                            <div className="upload-terms">
                                Beim hochladen der Dateien stimmen sie den{" "}
                                <a href="#" onClick={(e) => e.preventDefault()}>Allgemeinen Geschäftsbedingungen</a> von Prospector zu.
                            </div>

                            <div className="upload-btns-row">
                                <div className="upload-btn-box">
                                    <button
                                        type="button"
                                        className="upload-btn-main"
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        <span className="upload-btn-svg">{/* Datei icon */}</span>
                                        <span className="upload-btn-label">Dateien hinzufügen</span>
                                    </button>
                                </div>
                                <div className="upload-btn-box">
                                    <button
                                        type="button"
                                        className="upload-btn-main"
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        <span className="upload-btn-svg">{/* Ordner icon */}</span>
                                        <span className="upload-btn-label">Ordner hinzufügen</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        /* -------- File list / Queue state -------- */
                        <div className="card-body">
                            <h3 className="upload-list-title">Dateien zum Hochladen</h3>
                            <div className="upload-list-count">
                                Anzahl: <b>{files.length}</b>
                            </div>

                            {/* This area scrolls; the card stays fixed-size */}
                            <div className="upload-list-files" aria-live="polite">
                                {files.map((file, idx) => (
                                    <div key={`${file.name}-${idx}`} className="upload-list-file">
                                        <span title={file.name}>{file.name}</span>
                                        <button
                                            type="button"
                                            className="remove-icon-btn"
                                            onClick={() => handleRemoveFile(idx)}
                                            aria-label={`Datei ${file.name} entfernen`}
                                            title="Entfernen"
                                        >
                                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                                <circle cx="12" cy="12" r="11" fill="#fff" />
                                                <path d="M8 8L16 16M16 8L8 16" stroke="#d32f2f" strokeWidth="2" strokeLinecap="round" />
                                            </svg>
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <div className="upload-list-actions">
                                <button type="button" className="upload-btn" onClick={handleUpload}>
                                    Upload
                                </button>
                                <button type="button" className="clear-btn" onClick={handleCancel /* setShowUploadList(false) inside */}>
                                    Abbrechen
                                </button>
                            </div>

                            {error && <div className="error-message" role="alert">{error}</div>}
                            {notification && <div className="notification-message">{notification}</div>}
                        </div>
                    )}
                </section>


                <section className="upload-section-table">
                    <div className="table-block">
                        <div className="table-title">Ihre zu Prüfenden Immobilien</div>
                        <table className="custom-table">
                            <thead>
                                <tr>
                                    <th></th>
                                    <th>Titel:</th>
                                    <th>Datum</th>
                                    <th>Status</th>
                                    <th colSpan={4}></th>
                                </tr>
                            </thead>
                            <tbody>
                                {hardcodedFiles.map((row, idx) => (
                                    <tr key={row.id} className={row.status === "fertig" ? "row-fertig" : ""}>
                                        <td><input type="checkbox" defaultChecked /></td>
                                        <td>{row.title}</td>
                                        <td>{row.date}</td>
                                        <td>{row.status}</td>
                                        <td>
                                            <button className="table-btn archive-btn">zum Archiv hinzufügen</button>
                                        </td>
                                        <td>
                                            <button className="table-btn open-btn">öffnen</button>
                                        </td>
                                        <td>
                                            <button className="table-btn share-btn">teilen</button>
                                        </td>
                                        <td>
                                            <button className="table-btn download-btn">herunterladen</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="table-block">
                        <div className="table-title">Archiv</div>
                        <table className="custom-table">
                            <thead>
                                <tr>
                                    <th>Titel</th>
                                    <th>Datum</th>
                                    <th>Status</th>
                                    <th colSpan={4}></th>
                                </tr>
                            </thead>
                            <tbody>
                                {hardcodedArchive.map((row) => (
                                    <tr key={row.id}>
                                        <td><input type="checkbox" defaultChecked /> {row.title}</td>
                                        <td>{row.date}</td>
                                        <td>{row.status}</td>
                                        <td>
                                            <button className="table-btn delete-btn">löschen</button>
                                        </td>
                                        <td>
                                            <button className="table-btn open-btn">öffnen</button>
                                        </td>
                                        <td>
                                            <button className="table-btn share-btn">teilen</button>
                                        </td>
                                        <td>
                                            <button className="table-btn download-btn">herunterladen</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            </main>
            <Footer />
        </div>
    );
};

export default UploadSection;