import React, { useState, useEffect } from "react";
import Header from "../header/header";
import { useNavigate, useLocation } from "react-router-dom";
import "./admin.css";
import he from "he";
const getEmptyTemplate = () => ([
    { XML: [] },
    {
        temp: {
            artikel: [],
            lieferant: [],
            preise: [],
            merkmale: [],
            bilder: [],
            pdf: []
        }
    },
    {
        dynamic: {
            artikel: [],
            lieferant: [],
            preise: [],
            merkmale: [],
            bilder: [],
            pdf: []
        }
    },
    { tabs: [] }
]);

const Admin = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const [suppliers, setSuppliers] = useState([]);
    const [selectedSupplierId, setSelectedSupplierId] = useState("");
    const [error, setError] = useState("");
    const [data, setData] = useState(null);
    const [templateId, setTemplateId] = useState();
    const [templateName, setTemplateName] = useState();

    const resetState = () => {
        setTemplateName(null);
        setTemplateId(null);
        setData(null);
        setError("");
        setSelectedSupplierId("");
    };
    useEffect(() => {
        const fetchSupplierData = async () => {
            const userId = sessionStorage.getItem("userId");

            if (!userId) {
                sessionStorage.clear();
                setError("User ID not found. Logging out in 5 seconds...");
                setTimeout(() => navigate("/"), 5000);
                return;
            }

            try {
                const response = await fetch(
                    "https://bmeflex.com/Backend/api/public/api/GetSupplier",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({ Email: userId }),
                    }
                );

                const result = await response.json();
                if (result?.data) {
                    setSuppliers(result.data);
                }
            } catch (err) {
                console.error("API error:", err);
            }
        };

        fetchSupplierData();
    }, [navigate]);

    const fetchMappingTemplate = async (email, supplierId) => {
        try {
            const response = await fetch('https://bmeflex.com/Backend/api/public/api/GetMappingTemplate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    Email: email,
                    SupplierId: supplierId,
                }),
            });

            const data = await response.json();
            const templateData = data?.data?.[0];
            if (!templateData) return;
            setTemplateId(templateData?.TemplateId);
            setTemplateName(templateData?.TemplateName);
            const encodedTemplate = templateData.Template;
            const decoded = he.decode(encodedTemplate); // using "he" package
            const parsedTemplate = JSON.parse(decoded);


            return parsedTemplate;
        } catch (error) {
            console.error("Error fetching mapping template:", error);
        }
    };

    const handleSubmit = async () => {
        const selectedSupplier = suppliers.find(
            (sup) => sup.SupplierId.toString() === selectedSupplierId
        );

        if (!selectedSupplier) {
            console.warn("No supplier selected.");
            return;
        }

        const email = sessionStorage.getItem("userId");
        const supplierId = selectedSupplier?.SupplierId;

        const cleanedXml = await fetchMappingTemplate(email, supplierId);

        if (cleanedXml) {
            setData(cleanedXml); // index 2 holds `dynamic` mappings
        }
    };

    const updateXML = (index, value) => {
        const updated = [...data[0].XML];
        updated[index] = value;
        setData(prev => {
            const newData = [...prev];
            newData[0].XML = updated;
            return newData;
        });
    };

    const addXML = () => {
        setData(prev => {
            const newData = [...prev];
            newData[0].XML.push("");
            return newData;
        });
    };
    const updateTempField = (section, index, value) => {
        setData(prev => {
            const newData = [...prev];
            const updated = [...newData[1].temp[section]];
            updated[index] = value;
            newData[1].temp[section] = updated;
            return newData;
        });
    };
    const removeXML = (index) => {
        setData(prev => {
            const newData = [...prev];
            newData[0].XML.splice(index, 1);
            return newData;
        });
    };

    // const updateDynamic = (section, index, key, value) => {
    //     const updated = [...data[2].dynamic[section]];
    //     updated[index][key] = value;
    //     setData(prev => {
    //         const newData = [...prev];
    //         newData[2].dynamic[section] = updated;
    //         return newData;
    //     });
    // };

    const updateDynamic = (section, index, key, value) => {
        const updated = [...data[2].dynamic[section]];
        const xmlColumns = data[0].XML.map(x => x.trim().toLowerCase());
        const templateColumns = data[1].temp[section].map(x => x.trim().toLowerCase());
        const inputValue = value.trim().toLowerCase();

        // Validate source_column
        if (key === "source_column") {
            if (!xmlColumns.includes(inputValue)) {
                alert(`"${value}" is not a valid XML column.`);
                return;
            }
        }

        // Validate target_column
        if (key === "target_column") {
            const duplicate = updated.some(
                (row, i) =>
                    i !== index &&
                    row.target_column.trim().toLowerCase() === inputValue
            );

            if (duplicate) {
                alert(`"${value}" is already used as a target in "${section}".`);
                return;
            }

            if (!templateColumns.includes(inputValue)) {
                alert(`"${value}" is not a valid template column in section "${section}".`);
                return;
            }
        }

        // If all checks pass, update the row
        updated[index][key] = value;
        setData(prev => {
            const newData = [...prev];
            newData[2].dynamic[section] = updated;
            return newData;
        });
    };


    const addDynamic = (section) => {
        setData(prev => {
            const newData = [...prev];
            newData[2].dynamic[section].push({ source_column: "", target_column: "" });
            return newData;
        });
    };

    const removeDynamic = (section, index) => {
        setData(prev => {
            const newData = [...prev];
            newData[2].dynamic[section].splice(index, 1);
            return newData;
        });
    };

    const updateTab = (index, value) => {
        const updated = [...data[3].tabs];
        updated[index] = value;
        setData(prev => {
            const newData = [...prev];
            newData[3].tabs = updated;
            return newData;
        });
    };

    const addTab = () => {
        setData(prev => {
            const newData = [...prev];
            newData[3].tabs.push("");
            return newData;
        });
    };

    const removeTab = (index) => {
        setData(prev => {
            const newData = [...prev];
            newData[3].tabs.splice(index, 1);
            return newData;
        });
    };

    const handleSave = async () => {
        const userId = sessionStorage.getItem("userId");

        if (!userId) {
            sessionStorage.clear();
            setError("User ID not found. Logging out in 5 seconds...");
            setTimeout(() => navigate("/"), 5000);
            return;
        }

        const xml = data[0].XML;
        const temp = data[1].temp;
        const dynamic = data[2].dynamic;
        const tabs = data[3].tabs;
        const LockedFields = data[4].LockedFields;
        const lockedUndeletableNodes = data[5].lockedUndeletableNodes;

        // Validation
        const emptyXml = xml.some((x) => !x || x.trim() === "");
        const emptyTabs = tabs.some((t) => !t || t.trim() === "");
        const hasEmptyMapping = Object.entries(dynamic).some(([_, rows]) =>
            rows.some((row) => !row.source_column.trim() || !row.target_column.trim())
        );

        if (emptyXml || emptyTabs || hasEmptyMapping) {
            alert("🚫 Error: Please fill in all fields before saving!");
            return;
        }

        // ✅ Match exact structure
        const mergedTemplate = [
            { XML: xml },
            { temp: temp },
            { dynamic: dynamic },
            { tabs: tabs },
            { LockedFields: LockedFields },
            { lockedUndeletableNodes: lockedUndeletableNodes }
        ];
        const storeMappingPayload = {
            Email: userId,
            SupplierId: selectedSupplierId,
            TemplateId: templateId,
            TemplateName: templateName,
            Template: JSON.stringify(mergedTemplate),
        };

        try {
            const saveMappingResponse = await fetch(
                `https://bmeflex.com/Backend/api/public/api/StoreMappingTemplate`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(storeMappingPayload),
                }
            );

            const result = await saveMappingResponse.json();
            resetState();
        } catch (error) {
            console.error("Error saving mapping:", error);
            alert("❌ Failed to save mapping. Please try again.");
        }
    };
    const handleSupplierChange = async (value) => {
        setSelectedSupplierId(value);

        if (value === "new") {
            setData(getEmptyTemplate);
        }

    };
    const setDynamicCell = (section, index, key, value) => {
        const updated = [...data[2].dynamic[section]];
        updated[index][key] = value;
        setData(prev => {
            const newData = [...prev];
            newData[2].dynamic[section] = updated;
            return newData;
        });
    };
    const validateDynamicCell = (section, index, key, value) => {
        const updated = data[2].dynamic[section];
        const xmlColumns = data[0].XML.map(x => x.trim().toLowerCase());
        const templateColumns = data[1].temp[section].map(x => x.trim().toLowerCase());
        const inputValue = value.trim().toLowerCase();

        if (key === "source_column" && !xmlColumns.includes(inputValue)) {
            alert(`"${value}" is not a valid XML column.`);
            return;
        }

        if (key === "target_column") {
            const duplicate = updated.some(
                (row, i) =>
                    i !== index &&
                    row.target_column.trim().toLowerCase() === inputValue
            );

            if (duplicate) {
                alert(`"${value}" is already used in "${section}".`);
                return;
            }

            if (!templateColumns.includes(inputValue)) {
                alert(`"${value}" is not a valid template column in section "${section}".`);
                return;
            }
        }
    };
    const removeTempField = (section, index) => {
        setData(prev => {
            const newData = [...prev];
            const updated = [...newData[1].temp[section]];
            updated.splice(index, 1);
            newData[1].temp[section] = updated;
            return newData;
        });
    };
    const addTempField = (section) => {
        setData(prev => {
            const newData = [...prev];
            if (!Array.isArray(newData[1].temp[section])) {
                newData[1].temp[section] = [];
            }
            newData[1].temp[section].push("");
            return newData;
        });
    };
    // Add selected field to LockedFields[section]
    const addTempFieldLock = (section, value) => {
        setData((prevData) => {
            const updated = [...prevData];
            if (!updated[4].LockedFields[section].includes(value)) {
                updated[4].LockedFields[section].push(value);
            }
            return updated;
        });
    };

    // Remove field from LockedFields[section] by index
    const removeTempFieldLock = (section, index) => {
        setData((prevData) => {
            const updated = [...prevData];
            updated[4].LockedFields[section].splice(index, 1);
            return updated;
        });
    };
    const addTempFieldDelete = (section, value) => {
        setData((prevData) => {
            const updated = [...prevData];
            if (!updated[5].lockedUndeletableNodes[section].includes(value)) {
                updated[5].lockedUndeletableNodes[section].push(value);
            }
            return updated;
        });
    };
    const removeTempFieldDelete = (section, index) => {
        setData((prevData) => {
            const updated = [...prevData];
            updated[5].lockedUndeletableNodes[section].splice(index, 1);
            return updated;
        });
    };
    return (
        <div className="dashboard-container">
            <Header />
            {/* {error && <p className="error">{error}</p>} */}

            {suppliers.length > 0 && (
                <div className="supplier-select">
                    <label htmlFor="supplier">Select Supplier: </label>
                    <select
                        id="supplier"
                        value={selectedSupplierId}
                        onChange={(e) => handleSupplierChange(e.target.value)}>

                        <option value="">-- Select --</option>
                        <option value="new">Add New Template</option>

                        {suppliers.map((supplier) => (
                            <option key={supplier.SupplierId} value={supplier.SupplierId}>
                                {supplier.SupplierName}
                            </option>
                        ))}
                    </select>
                    <button onClick={handleSubmit}>Submit</button>
                </div>
            )}
            {data && (
                <div className="main-container">
                    <div className="editor-container">

                        {/* XML Section */}
                        <h2>XML Fields</h2>
                        <div className="xml-fields">
                            {data[0].XML.map((item, index) => (
                                <div key={index} className="input-row">
                                    <input
                                        value={item}
                                        onChange={(e) => updateXML(index, e.target.value)}
                                    />
                                    <button onClick={() => removeXML(index)}>❌</button>
                                </div>
                            ))}
                            <button onClick={addXML}>➕ Add Field</button>
                        </div>

                        {/* Temp Section */}
                        {/* <h2>Temp (Predefined Columns)</h2>
                        <div className="temp-section">
                            {Object.entries(data[1].temp).map(([section, fields]) => (
                                <div key={section}>
                                    <h4 style={{ color: "#007bff" }}>{section}</h4>
                                    <ul>
                                        {Array.isArray(fields) ? (
                                            fields.map((field, i) => <li key={i}>{field}</li>)
                                        ) : (
                                            <li style={{ color: "red" }}>
                                                <span style={{ marginRight: "5px" }}>🔴 ⚠️</span>
                                                Invalid format for <strong>"{section}"</strong>
                                            </li>
                                        )}
                                    </ul>
                                </div>
                            ))}
                        </div> */}
                        {/* Temp Section */}
                        <h2>Temp (Predefined Columns)</h2>
                        <div className="temp-section">
                            {Object.entries(data[1].temp).map(([section, fields]) => (
                                <div key={section} className="temp-group" style={{ marginBottom: '20px' }}>
                                    <h4 style={{ color: "#007bff" }}>{section}</h4>

                                    {Array.isArray(fields) ? (
                                        <div className="field-list">
                                            {fields.map((field, i) => (
                                                <div key={i} className="input-row">
                                                    <input
                                                        value={field}
                                                        onChange={(e) => updateTempField(section, i, e.target.value)}
                                                    />
                                                    <button onClick={() => removeTempField(section, i)}>❌</button>
                                                </div>
                                            ))}
                                            <button onClick={() => addTempField(section)}>➕ Add Field</button>
                                        </div>
                                    ) : (
                                        <div style={{ color: "red" }}>
                                            <span style={{ marginRight: "5px" }}>🔴 ⚠️</span>
                                            Invalid format for <strong>"{section}"</strong>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* Dynamic Mapping Section */}
                        <h2>Dynamic Mapping</h2>
                        {Object.entries(data[2].dynamic).map(([section, rows]) => (
                            <div key={section} className="dynamic-section">
                                <h4>{section}</h4>
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Source Column</th>
                                            <th>Target Column</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rows.map((row, index) => (
                                            <tr key={index}>
                                                <td>
                                                    <input
                                                        value={row.source_column}
                                                        // onChange={(e) =>
                                                        //     updateDynamic(section, index, "source_column", e.target.value)
                                                        // }
                                                        onChange={(e) =>
                                                            setDynamicCell(section, index, "source_column", e.target.value)
                                                        }
                                                        onBlur={(e) =>
                                                            validateDynamicCell(section, index, "source_column", e.target.value)
                                                        }
                                                    />
                                                </td>
                                                <td>
                                                    <input
                                                        value={row.target_column}
                                                        // onChange={(e) =>
                                                        //     updateDynamic(section, index, "target_column", e.target.value)
                                                        // }
                                                        onChange={(e) =>
                                                            setDynamicCell(section, index, "target_column", e.target.value)
                                                        }
                                                        onBlur={(e) =>
                                                            validateDynamicCell(section, index, "target_column", e.target.value)
                                                        }
                                                    />
                                                </td>
                                                <td>
                                                    <button onClick={() => removeDynamic(section, index)}>❌</button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                <button onClick={() => addDynamic(section)}>➕ Add Row</button>
                            </div>
                        ))}

                        {/* Tabs Section */}
                        <h2>Tabs</h2>
                        <div className="tabs-section">
                            {data[3].tabs.map((tab, index) => (
                                <div key={index} className="input-row">
                                    <input
                                        value={tab}
                                        onChange={(e) => updateTab(index, e.target.value)}
                                    />
                                    <button onClick={() => removeTab(index)}>❌</button>
                                </div>
                            ))}
                            <button onClick={addTab}>➕ Add Tab</button>
                        </div>

                        <h2>Temp (Locked Columns List)</h2>
                        <div className="temp-section">
                            {Object.entries(data[4].LockedFields).map(([section, fields]) => (
                                <div key={section} className="temp-group" style={{ marginBottom: '20px' }}>
                                    <h4 style={{ color: "#007bff" }}>{section}</h4>

                                    {Array.isArray(fields) ? (
                                        <div className="field-list">
                                            {fields.map((field, i) => (
                                                <div key={i} className="input-row">
                                                    <input
                                                        value={field}
                                                        readOnly
                                                    />
                                                    <button onClick={() => removeTempFieldLock(section, i)}>❌</button>
                                                </div>
                                            ))}

                                            {/* Dropdown to select and add a field */}
                                            <div className="input-row">
                                                <select
                                                    value=""
                                                    onChange={(e) => {
                                                        if (e.target.value) {
                                                            addTempFieldLock(section, e.target.value);
                                                            e.target.selectedIndex = 0; // reset dropdown
                                                        }
                                                    }}
                                                >
                                                    <option value="">-- Select Field to Add --</option>
                                                    {(data[1].temp?.[section] || [])
                                                        .filter((field) => !fields.includes(field))
                                                        .map((field, idx) => (
                                                            <option key={idx} value={field}>{field}</option>
                                                        ))}
                                                </select>
                                            </div>
                                        </div>
                                    ) : (
                                        <div style={{ color: "red" }}>
                                            <span style={{ marginRight: "5px" }}>🔴 ⚠️</span>
                                            Invalid format for <strong>"{section}"</strong>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                        <h2>Temp (Undeleteable Columns List)</h2>
                        <div className="temp-section">
                            {Object.entries(data[5].lockedUndeletableNodes).map(([section, fields]) => (
                                <div key={section} className="temp-group" style={{ marginBottom: '20px' }}>
                                    <h4 style={{ color: "#007bff" }}>{section}</h4>

                                    {Array.isArray(fields) ? (
                                        <div className="field-list">
                                            {fields.map((field, i) => (
                                                <div key={i} className="input-row">
                                                    <input
                                                        value={field}
                                                        readOnly
                                                    />
                                                    <button onClick={() => removeTempFieldDelete(section, i)}>❌</button>
                                                </div>
                                            ))}

                                            {/* Dropdown to select and add a field */}
                                            <div className="input-row">
                                                <select
                                                    value=""
                                                    onChange={(e) => {
                                                        if (e.target.value) {
                                                            addTempFieldDelete(section, e.target.value);
                                                            e.target.selectedIndex = 0; // reset dropdown
                                                        }
                                                    }}
                                                >
                                                    <option value="">-- Select Field to Add --</option>
                                                    {(data[1].temp?.[section] || [])
                                                        .filter((field) => !fields.includes(field))
                                                        .map((field, idx) => (
                                                            <option key={idx} value={field}>{field}</option>
                                                        ))}
                                                </select>
                                            </div>
                                        </div>
                                    ) : (
                                        <div style={{ color: "red" }}>
                                            <span style={{ marginRight: "5px" }}>🔴 ⚠️</span>
                                            Invalid format for <strong>"{section}"</strong>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* Save Button */}
                        <div className="save-section">
                            <button className="save-btn" onClick={handleSave}>
                                Save
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default Admin;
