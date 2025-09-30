
import React, { useState } from "react";
import "./ColumnDetailsPopup.css";

const ColumnDetailsPopup = ({ columnsPerTab, activeTab, onClose, updateColumnsPerTab }) => {
    const [draggedColumnName, setDraggedColumnName] = useState(null);

    const columns = columnsPerTab[activeTab] || [];

    const handleColumnChange = (index, field, value) => {
        const updatedTabColumns = [...columns];
        updatedTabColumns[index][field] = value;

        updateColumnsPerTab(prev => ({
            ...prev,
            [activeTab]: updatedTabColumns
        }));
    };

    const handleDragStart = (colName) => {
        setDraggedColumnName(colName);
    };

    const handleDrop = (dropIndex) => {
        if (!draggedColumnName) return;

        const newColumns = [...columns];
        const draggedIndex = newColumns.findIndex(col => col.oldColumn === draggedColumnName);
        if (draggedIndex === -1 || draggedIndex === dropIndex) return;

        const [movedColumn] = newColumns.splice(draggedIndex, 1);
        newColumns.splice(dropIndex, 0, movedColumn);

        updateColumnsPerTab(prev => ({
            ...prev,
            [activeTab]: newColumns
        }));

        setDraggedColumnName(null);
    };

    const handleDragOver = (event) => {
        event.preventDefault();
    };

    return (
        <div className="modal-overlay">
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <h2 className="modal-title">Column Details ({activeTab.toUpperCase()})</h2>
                <div className="modal-description">
                    <table className="column-table">
                        <thead>
                            <tr>
                                <th>No.</th>
                                <th>Old Column Name</th>
                                <th>New Column Name</th>
                                <th>Visible</th>
                            </tr>
                        </thead>
                        <tbody>
                            {columns.map((col, index) => (
                                <tr key={index} draggable
                                    onDragStart={() => handleDragStart(col.oldColumn)}
                                    onDragOver={handleDragOver}
                                    onDrop={() => handleDrop(index)}
                                >
                                    <td>{index + 1}</td>
                                    <td>
                                        <input
                                            type="text"
                                            value={col.oldColumn}
                                            disabled
                                            className="disabled-input"
                                        />
                                    </td>
                                    <td>
                                        <input
                                        className="new_column_name"
                                            type="text"
                                            value={col.newColumn}
                                            onChange={(e) => handleColumnChange(index, "newColumn", e.target.value)}
                                            placeholder="Enter new column name"
                                        />
                                    </td>
                                    <td>
                                        <input
                                            type="checkbox"
                                            checked={col.visible}
                                            onChange={(e) => handleColumnChange(index, "visible", e.target.checked)}
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="close-btn-container">
                    <button className="close-btn" onClick={onClose}>Save & close</button>
                </div>
            </div>
        </div>
    );
};

export default ColumnDetailsPopup;
