import React, { useState, useEffect, useRef } from "react";
// import { io } from "socket.io-client";
// import "./DashboardForm.css";
import "./screenMapping.css";
import { useNavigate, useLocation } from "react-router-dom";
import Header from "../header/header";
import ReactFlow, {
    Background,
    MarkerType,
    Controls,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { LOCALSERVER_URL_TEMP_PROCESS } from "../settings";
import he from 'he';
import FullPageLoader from '../component/FullPageLoader';

const ScreenMapping = () => {
    const navigation = useNavigate();
    const location = useLocation();
    const [data, setData] = useState([]);
    const userName = location.state?.userData;
    const [activeTab, setActiveTab] = useState('artikel');
    const [edges, setEdges] = useState([]);
    const [dynamicMappings, setDynamicMappings] = useState(); // Initially set to fullMappings
    const [selectedSupplier, setSelectedSupplier] = useState('');
    const [templateId, setTemplateId] = useState('');
    const [templateName, setTemplateName] = useState('');
    const [xmlColumns, setXmlColumns] = useState([]);
    const [targetGroups, setTargetGroups] = useState({});

    const [lockedTemplateColumns, setLockedTemplateColumns] = useState([]);
    const [lockedUndeletableNodes, setLockedUndeletableNodes] = useState({});

    const [tabs, setTabs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedEdge, setSelectedEdge] = useState(null);
    // const lockedTemplateColumns = {
    //     artikel: ['Stammartikelnr', 'Verweisnr'],
    //     preise: [],
    //     merkmale: [],
    //     bilder: [],
    //     pdf: [],
    //     lieferant: []
    // };
    // const lockedUndeletableNodes = {
    //     artikel: ['Herstellernr'],
    //     preise: [],
    //     merkmale: [],
    //     bilder: [],
    //     pdf: [],
    //     lieferant: []
    // };
    // 🟢 Lookup Tables for Mapping (Column Name -> Node ID)
    const xmlLookup = xmlColumns?.reduce((acc, col, idx) => {
        acc[col] = `xml-${idx}`;
        return acc;
    }, {});

    const targetLookups = {};
    Object.entries(targetGroups).forEach(([group, cols]) => {
        targetLookups[group] = cols.reduce((acc, col, idx) => {
            acc[col] = `${group}-${idx}`;
            return acc;
        }, {});
    });

    const xmlNodes = xmlColumns.map((col, idx) => ({
        id: `xml-${idx}`,
        data: { label: col },
        position: { x: 0, y: idx * 60 },
        sourcePosition: 'right',
        type: 'input'
    }));
    // 🟢 Dynamically build target nodes based on active tab
    const getTargetNodes = () => {
        const columns = targetGroups[activeTab];
        // 🔐 Prevent crash if columns is undefined or not an array
        if (!Array.isArray(columns)) return [];
        return columns.map((col, idx) => ({
            id: `${activeTab}-${idx}`,
            type: 'targetNode', // using the custom node
            data: { label: col },
            type: 'output',
            targetPosition: 'left',
            position: { x: 400, y: idx * 80 }
        }));
    };

    // 🟢 Static labels inside React Flow
    const labelNodes = [
        {
            id: 'xml-label',
            type: 'input',
            data: { label: 'XML Columns' },
            position: { x: 0, y: -60 },
            selectable: false,
            draggable: false,
            style: { background: 'transparent', border: 'none', fontWeight: 'bold', fontSize: '16px' },

        },
        {
            id: 'target-label',
            type: 'input',
            data: { label: 'Template Columns' },
            position: { x: 400, y: -60 },
            selectable: false,
            draggable: false,
            style: { background: 'transparent', border: 'none', fontWeight: 'bold', fontSize: '16px' },

        }
    ];

    // 🟢 Combine nodes for React Flow
    const nodes = [...labelNodes, ...xmlNodes, ...getTargetNodes()];
    // const nodes = [...xmlNodes, ...getTargetNodes()];

    // 🟢 When connecting
    const onConnect = (params) => {
        const sourceNode = nodes.find(n => n.id === params.source);
        const targetNode = nodes.find(n => n.id === params.target);
        const source_column = sourceNode?.data?.label;
        const target_column = targetNode?.data?.label;
        // ❌ Prevent connection to locked template columns
        if (lockedTemplateColumns?.[activeTab]?.includes(target_column)) {
            alert(`"${target_column}" is locked and cannot be mapped.`);
            return;
        }
        const alreadyMapped = edges.some(e => e.target === params.target);
        if (alreadyMapped) {
            alert('This target column is already mapped!');
            return;
        }

        const newEdge = {
            ...params,
            markerEnd: { type: MarkerType.ArrowClosed },
            style: { stroke: '#222', strokeWidth: 2 },
            data: { source_column, target_column }
        };

        setEdges((prev) => [...prev, newEdge]);

        // Update dynamicMappings state
        setDynamicMappings(prevMappings => ({
            ...prevMappings,
            [activeTab]: [
                ...prevMappings[activeTab].filter(m => m.target_column !== target_column),
                { source_column, target_column }
            ]
        }));
    };

    const exportMapping = async () => {

        setLoading(true);
        const mergedArray = [
            { XML: xmlColumns },
            { temp: targetGroups },
            { dynamic: dynamicMappings },
            { tabs: tabs },
            { LockedFields: lockedTemplateColumns },
            { lockedUndeletableNodes: lockedUndeletableNodes }
        ];

        const mergedJSONString = JSON.stringify(mergedArray);

        // ✅ First: Save mapping via StoreMappingTemplate
        const storeMappingPayload = {
            Email: data?.userId, // Assuming userId = email
            SupplierId: selectedSupplier?.SupplierId,
            TemplateId: templateId,
            TemplateName: templateName,
            Template: mergedJSONString,
        };
        try {
            const saveMappingResponse = await fetch(`https://bmeflex.com/Backend/api/public/api/StoreMappingTemplate`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(storeMappingPayload)
            });
            const saveResult = await saveMappingResponse.json();
            // console.log("Saved Mapping Response:", saveResult);

            // 🔁 Proceed only if save is successful
            if (!saveResult || saveResult.error) {
                throw new Error("Failed to save mapping template.");
            }
            // ✅ Now Upload file for preview
            const formData = new FormData();
            formData.append("method", "preview-file");
            formData.append("xmlFileName", data?.filename);
            formData.append("userId", data?.userId);
            formData.append("templateName", selectedSupplier?.SupplierReferenceNr);
            formData.append("supplierrefId", selectedSupplier?.SupplierReferenceId);
            formData.append("supplierName", selectedSupplier?.SupplierName);
            formData.append("new_data", mergedJSONString);
            const response = await fetch(`${LOCALSERVER_URL_TEMP_PROCESS}`, {
                method: "POST",
                body: formData
            });

            const responseData = await response.json();
            // console.log("Preview Data:", responseData);

            if (responseData.error) {
                throw new Error(responseData.error);
            }

            if (responseData.message === "First 300 rows extracted successfully.") {
                const formattedData = transformAllTabs(responseData.data);

                const formattedColumnsPerTab = tabs.reduce((acc, tab) => {
                    const columns = responseData.data[tab]?.columns || [];
                    acc[tab] = columns.map(col => ({
                        oldColumn: col.trim(),
                        newColumn: "",
                        visible: true
                    }));
                    return acc;
                }, {});

                // console.log("Formatted Data:", responseData);
                // Navigate with final data
                navigation("/dashboard", {
                    state: {
                        userData: userName,
                        response_Data: responseData,
                        formattedColumnsPerTab: formattedColumnsPerTab,
                        formattedData: formattedData,
                        dynamicMappings: dynamicMappings,
                        templateName: responseData.templateName,
                        supplierrefId: responseData.supplierrefId,
                        supplierName: responseData.supplierName,
                    }
                });
            }

        } catch (error) {
            console.error("Error in exportMapping:", error);
        } finally {
            setLoading(false); // 🔴 Hide loader
        }
    };


    function transformAllTabs(rawData) {

        const transformed = {};

        tabs.forEach(tab => {
            const { columns, rows } = rawData[tab];
            transformed[tab] = rows.map(row => {
                const obj = {};
                columns.forEach((col, index) => {
                    obj[col] = row[index] !== undefined ? row[index] : "";
                });
                return obj;
            });
        });

        return transformed;
    }

    useEffect(() => {
        if (
            !dynamicMappings ||
            !targetGroups?.[activeTab] ||
            !Array.isArray(dynamicMappings[activeTab])
        ) {
            return; // wait until data is ready
        }

        const currentMappings = dynamicMappings[activeTab] || [];

        const restoredEdges = currentMappings.map(m => ({
            id: `${m.source_column}->${m.target_column}`,
            source: xmlLookup?.[m.source_column] || "", // fallback to avoid crash
            target: targetLookups?.[activeTab]?.[m.target_column] || "",
            markerEnd: { type: MarkerType.ArrowClosed },
            style: { stroke: '#222', strokeWidth: 2 },
            data: m
        }));

        setEdges(restoredEdges);
    }, [activeTab, dynamicMappings]);


    // Fetch supplier list
    useEffect(() => {
        setLoading(true);
        setData(location.state.response_Data);
        setSelectedSupplier(location.state.selectedSupplier);
        fetchMappingTemplate(location.state.response_Data?.userId, location.state.selectedSupplier?.SupplierId);
        setLoading(false);
    }, []);

    // API call for mapping template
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
            // console.log("Screen Mapping Data", data);
            const templateData = data?.data?.[0];
            if (!templateData) return;

            setTemplateId(templateData.TemplateId);
            setTemplateName(templateData.TemplateName);
            const encodedTemplate = templateData.Template;
            const decoded = he.decode(encodedTemplate); // if using "he" package
            const parsedTemplate = JSON.parse(decoded);

            const xml = parsedTemplate.find(item => item.XML)?.XML || [];
            const temp = parsedTemplate.find(item => item.temp)?.temp || {};
            const tabs = parsedTemplate.find(item => item.tabs)?.tabs || [];
            const LockedFields = parsedTemplate.find(item => item.LockedFields)?.LockedFields || {};
            const lockedUndeletableNodes = parsedTemplate.find(item => item.lockedUndeletableNodes)?.lockedUndeletableNodes || {};



            // Optionally: dynamic mappings
            const dynamic = parsedTemplate.find(item => item.dynamic)?.dynamic || {};

            // ✅ Set them
            setXmlColumns(xml);
            setTargetGroups(temp);
            setTabs(tabs);
            setDynamicMappings(dynamic); // only if needed
            setLockedTemplateColumns(LockedFields);
            setLockedUndeletableNodes(lockedUndeletableNodes);
        } catch (error) {
            console.error("Error fetching mapping template:", error);
        }
    };
    const highlightedEdges = edges.map((edge) => ({
        ...edge,
        style:
            selectedEdge && selectedEdge.id === edge.id
                ? { stroke: "#ff0072", strokeWidth: 2 }
                : {}
    }));
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Delete' && selectedEdge) {
                const target_column = selectedEdge.data?.target_column;

                // 🔒 Prevent deletion if target_column is locked in the current tab
                if (lockedUndeletableNodes?.[activeTab]?.includes(target_column)) {
                    alert(`"${target_column}" is locked and cannot be deleted.`);
                    return;
                }

                // ✅ Safe to delete
                setEdges((eds) => eds.filter((el) => el.id !== selectedEdge.id));

                setDynamicMappings((prev) => ({
                    ...prev,
                    [activeTab]: prev[activeTab].filter(
                        m =>
                            !(
                                m.source_column === selectedEdge.data.source_column &&
                                m.target_column === selectedEdge.data.target_column
                            )
                    )
                }));

                setSelectedEdge(null);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [selectedEdge, activeTab]);


    return (
        <div className="dashboard-container">
            {loading && <FullPageLoader message={"Save Mapping and Preview"} />}
            <Header />

            <div className="page-wrapper">

                {/* Sidebar */}
                <div className="sidebar">
                    <div className="sidebar-buttons">
                        <h4 className="sidebar-header">Template</h4>
                        {Object.keys(targetGroups).map((group) => (
                            <button
                                key={group}
                                onClick={() => setActiveTab(group)}
                                className={`sidebar-button ${activeTab === group ? 'active' : ''}`}
                            >
                                {group.toUpperCase()}
                            </button>
                        ))}
                    </div>

                    {/* Info Box */}
                    <div className="info-box">
                        <span>ℹ️</span>
                        <span>Click on a connector line and press delete key to delete the mapping.</span>
                    </div>
                </div>

                {/* Main Content */}
                <div className="main-content">
                    <h2>Mapping between XML to CSV template</h2>
                    <ReactFlow
                        nodes={nodes}
                        // edges={edges}
                        edges={highlightedEdges}
                        onConnect={onConnect}
                        // onEdgeClick={(e, edge) => {
                        //     e.stopPropagation();
                        //     setEdges((eds) => eds.filter((el) => el.id !== edge.id));
                        //     setDynamicMappings(prevMappings => ({
                        //         ...prevMappings,
                        //         [activeTab]: prevMappings[activeTab].filter(
                        //             m => !(m.source_column === edge.data.source_column && m.target_column === edge.data.target_column)
                        //         )
                        //     }));
                        // }}
                        onEdgeClick={(e, edge) => {
                            e.stopPropagation();
                            setSelectedEdge(edge);
                        }}
                        onPaneClick={() => setSelectedEdge(null)}
                        fitView
                    >
                        <Background />
                        <Controls />
                    </ReactFlow>

                    {/* Save Button */}
                    <button className="save-button" onClick={exportMapping}>
                        Save Mapping
                    </button>
                </div>
            </div>
        </div>


    );
};

export default ScreenMapping;
