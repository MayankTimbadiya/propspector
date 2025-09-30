import React, { useState, useEffect, useRef } from "react";
// import { io } from "socket.io-client";
import "./DashboardForm.css";
import "./ColumnDetailsPopup.css";
import { useNavigate, useLocation } from "react-router-dom";
import { LOCALSERVER_URL_PROCESS, LOCALSERVER_URL_DISCONNECT, LOCALSERVER_URL_TEMP_PROCESS } from "../settings";
import ColumnDetailsPopup from "./ColumnDetailsPopup";
import JSZip from "jszip"; // Import JSZip for ZIP file inspection
import Header from "../header/header";
import FullPageLoader from '../component/FullPageLoader';


const Dashboard = () => {
    const [file, setFile] = useState(null);
    const [data, setData] = useState([]);
    const [zipFileName, setZipFileName] = useState("");
    const [notification, setNotification] = useState("");
    const [loading, setLoading] = useState(false);
    const [disableUploadBtn, setDisableUploadBtn] = useState(false);
    const location = useLocation();
    const userName = location.state?.userData;
    // const [columns, setColumns] = useState([]); // All columns
    const [columns, setColumns] = useState(
        Object.keys(data[0] || []).map(col => ({ oldColumn: col, visible: true, newColumn: "" }))
    );
    const navigation = useNavigate();
    const [isColumnsDropdownOpen, setIsColumnsDropdownOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const dropdownRef = useRef(null);
    const [rowCount, setRowCount] = useState(100);
    const fileInputRef = useRef(null);  // ✅ Create a ref for the file input
    const [dragging, setDragging] = useState(false);
    const [error, setError] = useState("");
    const [processedRowss, setProcessedRows] = useState(0);
    const eventSourceRef = useRef(null); // 🔹 Store SSE reference
    const [isProcessing, setIsProcessing] = useState(false); // Track processing state
    const [isPopupOpen, setIsPopupOpen] = useState(false); // Popup state
    const [editingIndex, setEditingIndex] = useState(null);
    const [editedColumn, setEditedColumn] = useState("");
    const [draggedColumnName, setDraggedColumnName] = useState(null);
    const [processBtnClickOrNot, setProcessBtnClickOrNot] = useState(false);
    const abortControllerRef = useRef(new AbortController());
    const [activeTab, setActiveTab] = useState('artikel'); // default to artikel
    const [rows, setRows] = useState([]);
    const [dynamicMappings, setDynamicMappings] = useState([]);
    const [templateName, setTemplateName] = useState("");
    const [supplierRefId, setSupplierRefId] = useState("");
    const [supplierName, setSpplierName] = useState("");


    useEffect(() => {
        // Close dropdown when clicking outside
        const handleOutsideClick = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsColumnsDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutsideClick);
        return () => document.removeEventListener("mousedown", handleOutsideClick);
    }, []);



    const handleDisconnect = async (reason) => {
        const userId = sessionStorage.getItem("userId");
        if (!userId) {
            console.warn("⚠️ User ID not found. Skipping disconnect.");
            return;
        }

        // console.log("📤 Sending disconnect request...", reason);
        if (reason === "logout") {
            handleLogout();
        }
        try {
            // clearing frontend variables
            const formData = new FormData();
            formData.append("userId", userId);
            if (data.length > 0 && !processBtnClickOrNot) {
                // console.log("Clearing user data...", data.length, processBtnClickOrNot);
                formData.append("method", "clear-user-data");
                // ✅ Abort any pending requests
                if (abortControllerRef.current) {
                    abortControllerRef.current.abort();
                    // console.log("⛔ All pending requests aborted.");
                }
            } else {
                formData.append("reason", reason); // ✅ Add reason parameter
            }

            const url =
                data.length > 0
                    ? !processBtnClickOrNot
                        ? LOCALSERVER_URL_PROCESS
                        : LOCALSERVER_URL_DISCONNECT
                    : LOCALSERVER_URL_DISCONNECT;

            const response = await fetch(url, {
                method: "POST",
                body: formData,
            });

            const result = await response.json();
            // console.log("✅ Disconnect Response:", result);
            resetState();

            // if (result.message === "User data cleared successfully." || result.message === "Process stopped successfully.") {
            //     resetState();
            //     setNotification("Stopping Upload File...");
            //     setTimeout(() => {
            //         setNotification("");
            //     }, 2000);
            // }
        } catch (error) {
            console.error("❌ Error sending disconnect request:", error);
        } finally {

        }
    };

    // ✅ Call `disconnect.php` when user closes tab, refreshes page, or logs out
    useEffect(() => {
        const handleBeforeUnload = () => handleDisconnect("browser_close");
        window.addEventListener("beforeunload", handleBeforeUnload);

        return () => {
            window.removeEventListener("beforeunload", handleBeforeUnload);
        };
    }, []);


    useEffect(() => {
        setData(location.state.formattedData);
        setColumns(location.state.formattedColumnsPerTab);
        setTemplateName(location.state.templateName);
        setSupplierRefId(location.state.supplierrefId);
        setSpplierName(location.state.supplierName);


        const defaultTab = Object.keys(location.state.response_Data?.data)[0] || 'artikel';
        setActiveTab(defaultTab);
        setZipFileName(location.state.response_Data?.filename);
        setDynamicMappings(location?.state?.dynamicMappings);
    }, []);


    function handleTabChange(tabKey) {
        setActiveTab(tabKey);
        setRows(data[tabKey]?.rows || []);
    }




    const handleDownload = async () => {

        if (!zipFileName) return alert("No ZIP file available");
        const userId = sessionStorage.getItem("userId"); // Retrieve from local storage
        if (!userId) return alert("User ID is required");

        try {
            //Step 0: Check download status before continuing
            const statusResponse = await fetch("https://bmeflex.com/Backend/api/public/api/CheckDownloadStatus", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    Email: userId, // <-- Update this if needed
                }),
            });

            const statusData = await statusResponse.json();
            // If status is NOT valid, stop here
            if (statusData.Status !== "valid") {
                setError("Your account is not valid for download. Please contact support.");
                setTimeout(() => {
                    setError("");
                }, 10000);
                return;
            }

            // If status is valid, proceed with download
            // Call UpdateDownloadStatus API after valid status
            await fetch("https://bmeflex.com/Backend/api/public/api/UpdateDownloadStatus", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    Email: userId,
                }),
            });

            setDisableUploadBtn(true);
            setIsProcessing(true);
            // Show dynamic message based on RowLimit
            let userMessage = "Processing data. Your download will begin shortly...";
            if (statusData.RowLimit !== "unlimited") {
                userMessage = `Only the first ${statusData.RowLimit} article will be included in the download as per your current access level. Processing now...`;
            }
            setNotification(userMessage);
            const formData = new FormData();
            formData.append("method", "process-csv"); // ✅ Add method name
            formData.append("zipFileName", zipFileName);
            formData.append("userId", userId);
            formData.append("columnOrder", JSON.stringify(columns));
            formData.append("dynamicMappings", JSON.stringify(dynamicMappings));
            templateName && formData.append("templateName", templateName);
            supplierRefId && formData.append("supplierrefId", supplierRefId);
            supplierName && formData.append("supplierName", supplierName);
            const rowLimitValue = statusData.RowLimit === "unlimited" ? -1 : parseInt(statusData.RowLimit);
            formData.append("rowLimit", rowLimitValue);

            setProcessBtnClickOrNot(true);
            // ✅ Step 1: Update CSV on Server with New Column Order
            // LOCALSERVER_URL_PROCESS
            const response = await fetch(`${LOCALSERVER_URL_TEMP_PROCESS}`, {
                method: "POST",
                body: formData
            });
            const data = await response.json();
            // console.log("data", data);
            if (data.error) {
                throw new Error(data.error);
            }
            // ✅ Ensure server confirms success before downloading
            // if (updateResponse.data.message !== "CSV Updatd Successfully") {
            //     alert("Error updating CSV. Please try again.");
            //     return;
            // }
            
            if (data.message === "CSV files successfully created and compressed." || "All 4 CSV files created and zipped.") {
                // ✅ Step 2: Wait before requesting download
                const formData = new FormData();
                formData.append("method", "download-zip"); // ✅ Add method name
                formData.append("zipFileName", data?.zipFileName);
                formData.append("userId", data?.userId);
                setTimeout(async () => {
                    const response = await fetch(`${LOCALSERVER_URL_PROCESS}`, {
                        method: "POST",
                        body: formData
                    });
                    if (!response.ok) {
                        throw new Error(`Download Error: ${response.statusText}`);
                    }

                    //  Convert Response to a Blob (Binary Large Object)
                    const blob = await response.blob();

                    //  Create a Downloadable URL
                    const zipFileUrl = window.URL.createObjectURL(blob);

                    //  Force Download Using a Hidden Link
                    const link = document.createElement("a");
                    link.href = zipFileUrl;
                    link.download = "Bmeflex data download"; //  File name for the downloaded file
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);

                    //  Cleanup
                    window.URL.revokeObjectURL(zipFileUrl);
                }, 2000); //  Wait 2 seconds before requesting download
                resetState();
                navigation("/upload", { state: { userData: userName } });

            }
        } catch (error) {
            console.error("Error in downloading file:", error);
            alert("Failed to download file. Please try again.");
        }
    };

    const handleDragStart = (colName) => {
        setDraggedColumnName(colName); // Track column name
    };

    const handleDrop = (dropIndex) => {
        if (!draggedColumnName) return;

        setColumns(prev => {
            const tabCols = [...prev[activeTab]];

            const draggedIndex = tabCols.findIndex(col => col.oldColumn === draggedColumnName);
            if (draggedIndex === -1 || draggedIndex === dropIndex) return prev; // Do nothing if invalid

            // Move dragged column
            const [movedColumn] = tabCols.splice(draggedIndex, 1);
            tabCols.splice(dropIndex, 0, movedColumn);

            return {
                ...prev,
                [activeTab]: tabCols
            };
        });

        setDraggedColumnName(null);
    };

    const handleDragOver = (event) => {
        event.preventDefault(); // Allow drop
    };

    const handleRemoveColumn = (index) => {
        setColumns(prev => {
            const newColumns = [...prev[activeTab]];

            // Just mark the column invisible without reordering
            newColumns[index] = {
                ...newColumns[index],
                visible: false
            };

            return {
                ...prev,
                [activeTab]: newColumns
            };
        });
    };

    const toggleSelectAll = () => {
        setColumns(prev => {
            const allVisible = prev[activeTab].every(col => col.visible);
            return {
                ...prev,
                [activeTab]: prev[activeTab].map(col => ({ ...col, visible: !allVisible }))
            };
        });
    };



    const handleLogout = async () => {
        const userEmail = sessionStorage.getItem("userId"); // Retrieve stored email
        if (!userEmail) {
            console.error("No user email found for logout.");
            return;
        }

        try {
            const response = await fetch("https://bmeflex.com/Backend/api/public/api/Logout", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ Email: userEmail }),
            });

            const data = await response.json();

            if (data.message === "Successfully Logout") {
                // console.log("Logout successful:", data);
                localStorage.removeItem("userToken");
                sessionStorage.removeItem("userId");
                navigation("/"); // Redirect to login page
            } else {
                console.error("Logout failed:", data.message);
            }
        } catch (error) {
            console.error("Error logging out:", error);
        }
    };
    // ✅ Reset file input and state
    const resetState = () => {
        // setShouldConnect(false);

        // 🔹 Disconnect SSE if it's active
        if (eventSourceRef.current) {
            eventSourceRef.current.close();
            eventSourceRef.current = null;
        }
        setFile(null);
        setData([]);
        setColumns([]);
        setZipFileName("");
        setNotification("");
        setLoading(false);
        setDisableUploadBtn(false);
        setProcessedRows(0)
        setIsProcessing(false);
        setProcessBtnClickOrNot(false);
        // ✅ Reset the file input field
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };





    // ✅ Start Editing Header Name
    const handleEditStart = (index) => {
        setEditingIndex(index);
        setEditedColumn(columns[activeTab][index]?.newColumn || columns[activeTab][index].oldColumn);
    };

    const handleEditSave = (index) => {
        if (editedColumn.trim() === "") return;

        setColumns(prev => ({
            ...prev,
            [activeTab]: prev[activeTab].map((col, i) =>
                i === index ? { ...col, newColumn: editedColumn } : col
            )
        }));

        setEditingIndex(null);
        setEditedColumn("");
    };

    // Function to open/close popup
    const handleOpenPopup = () => setIsPopupOpen(true);
    const handleClosePopup = () => setIsPopupOpen(false);

    return (
        <div className="dashboard-container">
            {isProcessing && <FullPageLoader message={notification} />}

            <Header />
            <main className="dashboard-content">

                {error && <p className="error-message">{error}</p>}
                <div className="tabs">
                    <button className="back-button" onClick={() => window.history.back()}>
                        ← Back
                    </button>
                    {Object.keys(data).map((tabKey) => (
                        <button
                            key={tabKey}
                            className={`tab-button ${activeTab === tabKey ? 'active' : ''}`}
                            onClick={() => handleTabChange(tabKey)}
                        >
                            {tabKey.toUpperCase()}
                        </button>
                    ))}
                </div>

                {/* Your existing table-container code stays here */}
                {activeTab && data[activeTab] && (
                    <div className="table-container">
                        {/* 🔹 Column Selection Dropdown */}
                        <div className="dropdowns-wrapper">
                            <div className="dropdown columns-dropdown" ref={dropdownRef}>
                                <label>Select Columns:</label>
                                <div className="dropdown-header" onClick={() => setIsColumnsDropdownOpen(!isColumnsDropdownOpen)}>
                                    {`${columns[activeTab].filter(col => col.visible).length} of ${columns[activeTab].length} columns`}
                                    <span className="dropdown-arrow">&#9662;</span>
                                </div>
                                {isColumnsDropdownOpen && (
                                    <div className="dropdown-menu">
                                        <div className="search-container">
                                            <input
                                                type="text"
                                                placeholder="Search columns..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                                className="search-input"
                                            />
                                        </div>
                                        {columns[activeTab].length > 0 && (
                                            <label className="checkbox-label">
                                                <input
                                                    type="checkbox"
                                                    checked={columns[activeTab].every(col => col.visible)}
                                                    onChange={toggleSelectAll}
                                                />
                                                Select All
                                            </label>
                                        )}

                                        {columns[activeTab] && columns[activeTab].length > 0 ? (
                                            columns[activeTab]
                                                .filter(col => col.oldColumn.toLowerCase().includes(searchTerm.toLowerCase()))
                                                .map((col) => (
                                                    <label key={col.oldColumn} className="checkbox-label">
                                                        <input
                                                            type="checkbox"
                                                            checked={col.visible}
                                                            onChange={() => {
                                                                setColumns(prev => ({
                                                                    ...prev,
                                                                    [activeTab]: prev[activeTab].map((c) =>
                                                                        c.oldColumn === col.oldColumn
                                                                            ? { ...c, visible: !c.visible }
                                                                            : c
                                                                    )
                                                                }));
                                                            }}
                                                        />
                                                        {col.newColumn || col.oldColumn}
                                                    </label>
                                                ))
                                        ) : (
                                            <p>No columns found</p>
                                        )}


                                    </div>
                                )}
                            </div>

                            {/* 🔹 Rows Dropdown */}
                            <div className="dropdown">
                                <label>Rows:</label>
                                <select
                                    value={rowCount}
                                    onChange={(e) => setRowCount(Number(e.target.value))}
                                >
                                    <option value={100}>100</option>
                                    <option value={200}>200</option>
                                    <option value={300}>300</option>
                                </select>
                            </div>
                            <div className="column-details-button-container">
                                <button className="column-details-button" onClick={handleDownload}>
                                    Download File
                                </button>
                                <button className="column-details-button" onClick={handleOpenPopup}>
                                    Column Adjustment
                                </button>
                            </div>
                            {isPopupOpen && <ColumnDetailsPopup columnsPerTab={columns} activeTab={activeTab} onClose={handleClosePopup} updateColumnsPerTab={setColumns} />}
                        </div>

                        {/* 🔹 Scrollable Table */}
                        <div className="scrollable-table">
                            <table border="1">
                                <thead>
                                    <tr>
                                        <th>No.</th>
                                        {columns[activeTab]
                                            .map((col, realIndex) => col.visible ? (
                                                <th key={realIndex} draggable
                                                    onDragStart={() => handleDragStart(col.oldColumn)}
                                                    onDragOver={handleDragOver}
                                                    onDrop={() => handleDrop(realIndex)}
                                                >
                                                    {editingIndex === realIndex ? (
                                                        <>
                                                            <input
                                                                type="text"
                                                                value={editedColumn}
                                                                onChange={(e) => setEditedColumn(e.target.value)}
                                                                onBlur={() => handleEditSave(realIndex)}
                                                                onKeyDown={(e) => e.key === "Enter" && handleEditSave(realIndex)}
                                                                autoFocus
                                                            />
                                                            <button className="save-header-button" onClick={() => handleEditSave(realIndex)}>✅</button>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <span>{col.newColumn || col.oldColumn}</span> <br />
                                                            <button className="edit-header-button" onClick={() => handleEditStart(realIndex)}>🖉</button>
                                                        </>
                                                    )}
                                                    <button className="remove-column-button" onClick={() => handleRemoveColumn(realIndex)}>❌</button>
                                                </th>
                                            ) : null)
                                        }

                                    </tr>
                                </thead>

                                <tbody>
                                    {data[activeTab].slice(0, rowCount).map((row, rowIndex) => (

                                        <tr key={rowIndex}>
                                            <td>{rowIndex + 1}</td>

                                            {columns[activeTab].filter(col => col.visible).map((col, colIndex) => {
                                                return (
                                                    <td key={colIndex}>
                                                        {row[col.oldColumn] !== undefined && row[col.oldColumn] !== "" ? row[col.oldColumn] : ''}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )
                }
            </main >
        </div >
    );
};

export default Dashboard;
