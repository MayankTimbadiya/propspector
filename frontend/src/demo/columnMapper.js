import React, { useState, useEffect } from 'react';
import ReactFlow, {
    Background,
    Controls,
    addEdge,
    MarkerType,
    Handle,
    Position,
} from 'reactflow';
import 'reactflow/dist/style.css';

// XML columns
const xmlColumns = [
    "SUPPLIER_AID", "DESCRIPTION_SHORT", "DESCRIPTION_LONG", "EAN",
    "MANUFACTURER_AID", "MANUFACTURER_NAME", "DELIVERY_TIME", "ORDER_UNIT",
    "CONTENT_UNIT", "NO_CU_PER_OU", "PRICE_QUANTITY", "QUANTITY_MIN",
    "QUANTITY_INTERVAL", "PRICE_AMOUNT_net_list", "PRICE_CURRENCY_net_list",
    "TAX_net_list", "LOWER_BOUND_net_list", "PRICE_AMOUNT_net_customer",
    "PRICE_CURRENCY_net_customer", "TAX_net_customer", "LOWER_BOUND_net_customer",
    "MIME_TYPE", "MIME_SOURCE", "MIME_PURPOSE"
];

// Target groups
const targetGroups = {
    artikel: [
        'Stammartikelnr', 'Herstellernr', 'Verweisnr', 'Bez1', 'Bez2', 'Bez3',
        'Beschreibung1', 'Beschreibung2', 'Referenz', 'Gewicht', 'Zolltarif'
    ],
    lieferant: ['Verweisnr', 'LieferantenID', 'Lieferanten_Artikelnummer'],
    preise: ['Verweisnr', 'Menge', 'VK-Preis'],
    merkmale: ['Verweisnr', 'Merkmal', 'Wert', 'Einheit'],
    bilder: ['HerstellerNr', 'Bild-Datei-Name', 'Bezeichnung_DE', 'Bezeichnung_EN'],
    pdf: ['HerstellerNr', 'PDF-Datei-Name', 'ButtonBezeichnung_DE', 'ButtonBezeichnung_EN']
};


const ColumnMapper = () => {
    const [activeTab, setActiveTab] = useState('artikel');
    const [edges, setEdges] = useState([]);

    // 🟢 Lookup Tables for Mapping (Column Name -> Node ID)
    const xmlLookup = xmlColumns.reduce((acc, col, idx) => {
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
        return columns.map((col, idx) => ({
            id: `${activeTab}-${idx}`,
            type: 'targetNode', // using the custom node
            data: { label: col },
            type: 'output',
            targetPosition: 'left',
            position: { x: 400, y: idx * 80 }
        }));
    };

    const nodes = [...xmlNodes, ...getTargetNodes()];

    // 🟢 When connecting
    const onConnect = (params) => {
        const sourceNode = nodes.find(n => n.id === params.source);
        const targetNode = nodes.find(n => n.id === params.target);
        const sourceLabel = sourceNode?.data.label;
        const targetLabel = targetNode?.data.label;

        const alreadyMapped = edges.some(e => e.target === params.target);
        if (alreadyMapped) {
            alert('This target column is already mapped!');
            return;
        }

        setEdges((prev) => [
            ...prev,
            {
                ...params,
                markerEnd: { type: MarkerType.ArrowClosed },
                style: { stroke: '#222', strokeWidth: 2 },
                data: { sourceLabel, targetLabel } // 🟢 save readable column names here
            }
        ]);
    };

    // 🟢 Export Mapping with column names
    const exportMapping = () => {
        const mapped = edges.map(e => ({
            source_column: e.data.sourceLabel,
            target_column: e.data.targetLabel
        }));
        console.log('Mapping to Save in DB:', mapped);
        alert('Mapping has been logged to the console!');
    };

    // 🟢 Load saved edges from DB
    useEffect(() => {
        const savedMappingsFromDB = [
            { source_column: 'SUPPLIER_AID', target_column: 'Stammartikelnr' },
            { source_column: 'MANUFACTURER_NAME', target_column: 'Bez2' }
        ];
        const restoredEdges = savedMappingsFromDB.map(m => ({
            id: `${m.source_column}->${m.target_column}`,
            source: xmlLookup[m.source_column],
            target: targetLookups[activeTab][m.target_column],
            markerEnd: { type: MarkerType.ArrowClosed },
            style: { stroke: '#222', strokeWidth: 2 },
            data: m
        }));
        setEdges(restoredEdges);
    }, [activeTab]); // refresh on tab change

    return (
        <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: '#f5f5f5' }}>
            {/* Tabs */}
            <div style={{ padding: '12px 0', background: '#fff', display: 'flex', justifyContent: 'center', gap: '12px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                {Object.keys(targetGroups).map((group) => (
                    <button
                        key={group}
                        onClick={() => setActiveTab(group)}
                        style={{
                            padding: '8px 16px',
                            background: activeTab === group ? '#007bff' : '#e0e0e0',
                            color: activeTab === group ? '#fff' : '#000',
                            border: 'none',
                            borderRadius: '4px',
                            fontWeight: 'bold',
                            cursor: 'pointer'
                        }}
                    >
                        {group.toUpperCase()}
                    </button>
                ))}
            </div>

            {/* React Flow Canvas */}
            <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
                <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    onConnect={onConnect}
                    onEdgeClick={(e, edge) => {
                        e.stopPropagation();
                        setEdges((eds) => eds.filter((el) => el.id !== edge.id));
                    }}
                    fitView
                >
                    <Background />
                    <Controls />
                </ReactFlow>

                {/* Export Button */}
                <div style={{ position: 'absolute', bottom: 30, left: '50%', transform: 'translateX(-50%)' }}>
                    <button
                        onClick={exportMapping}
                        style={{
                            padding: '12px 24px',
                            background: '#007bff',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                            fontWeight: '600'
                        }}
                    >
                        Export Mapping
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ColumnMapper;
