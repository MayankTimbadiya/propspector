{data.length > 0 ? (
    <div className="table-container">
        {/* 🔹 Column Selection Dropdown */}
        <div className="dropdowns-wrapper">

            <div className="dropdown columns-dropdown" ref={dropdownRef}>
                <label>Select Columns:</label>
                <div className="dropdown-header" onClick={() => setIsColumnsDropdownOpen(!isColumnsDropdownOpen)}>
                    {`${columns.filter(col => col.visible).length} of ${columns.length} columns`}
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

                        {/* ✅ Show "Select All" only if columns exist */}
                        {columns.length > 0 && (
                            <label className="checkbox-label">
                                <input
                                    type="checkbox"
                                    checked={columns.every(col => col.visible)}
                                    onChange={toggleSelectAll}
                                />
                                Select All
                            </label>
                        )}
                        {/* ✅ Ensure dropdown renders columns correctly */}
                        {columns.length > 0 ? (
                            columns
                                .filter(col => col.newColumn || col.oldColumn && col.newColumn || col.oldColumn.toLowerCase().includes(searchTerm.toLowerCase()))
                                .map((col, index) => (
                                    <label key={index} className="checkbox-label">
                                        <input
                                            type="checkbox"
                                            checked={col.visible}
                                            onChange={() => setColumns(prev => prev.map(c => c.oldColumn === col.oldColumn ? { ...c, visible: !c.visible } : c))}
                                        />
                                        {col.newColumn || col.oldColumn}
                                    </label>
                                ))
                        ) : (
                            <p>No columns found</p> // ✅ Show message if columns are empty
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
                <button className="column-details-button" onClick={handleOpenPopup}>
                    Column Adjustment
                </button>
            </div>
            {/* 📌 Column Details Popup */}
            {isPopupOpen && <ColumnDetailsPopup columns={columns} onClose={handleClosePopup} updateColumns={setColumns}
            />}
        </div>

        {/* 🔹 Scrollable Table */}
        <div className="scrollable-table">
            <table border="1">
                <thead>
                    <tr>
                        <th>No.</th>
                        {columns && columns.length > 0 ? (
                            columns.filter(col => col.visible).map((col, index) => (
                                <th key={index} draggable
                                    onDragStart={() => handleDragStart(col.oldColumn)}
                                    onDragOver={handleDragOver}
                                    onDrop={() => handleDrop(index)}
                                >
                                    {/* 🔹 Editable Header */}
                                    {editingIndex === index ? (
                                        <>
                                            <input
                                                type="text"
                                                value={editedColumn}
                                                onChange={(e) => setEditedColumn(e.target.value)}
                                                onBlur={() => handleEditSave(index)}
                                                onKeyDown={(e) => e.key === "Enter" && handleEditSave(index)}
                                                autoFocus
                                            />
                                            <button className="save-header-button" onClick={() => handleEditSave(index)}>✅</button>
                                        </>
                                    ) : (
                                        <>
                                            <span> {col.newColumn || col.oldColumn} </span> <br /> {/* ✅ Show renamed column name */}
                                            <button className="edit-header-button" onClick={() => handleEditStart(index)}>🖉</button>
                                        </>
                                    )}
                                    <button className="remove-column-button" onClick={() => handleRemoveColumn(index)}>❌</button>
                                </th>
                            ))
                        ) : (
                            <th>No columns found</th>
                        )}
                    </tr>
                </thead>

                <tbody>
                    {data.slice(0, rowCount).map((row, rowIndex) => (
                        <tr key={rowIndex}>
                            <td>{rowIndex + 1}</td>
                            {columns.filter(col => col.visible).map((col, colIndex) => {
                                return (
                                    <td key={colIndex}>
                                        {row[col.oldColumn] !== undefined && row[col.oldColumn] !== "" ? row[col.oldColumn] : "N/A"}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </div>
) : (
    <p></p>
)}