import { useState, useEffect } from "react";
import { getSystemLogs } from "../api";
import { Link } from "react-router-dom";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function SystemLog() {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [filterDateFrom, setFilterDateFrom] = useState("");
    const [filterDateTo, setFilterDateTo] = useState("");

    const fetchLogs = async () => {
        try {
            const response = await getSystemLogs();
            setLogs(response.data);
        } catch (err) {
            console.error("Error fetching logs:", err);
            setError("No se pudieron cargar los registros.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, []);

    const handleExportPDF = () => {
        const doc = new jsPDF();
        doc.text("Registro de Bitácora", 14, 15);
        doc.setFontSize(10);
        doc.text(`Generado: ${new Date().toLocaleString()}`, 14, 22);

        const tableColumn = ["#", "Usuario", "Acción", "Ruta", "Método", "IP", "Estado", "Fecha"];
        const tableRows = [];

        getFilteredLogs().forEach((log, index) => {
            const logData = [
                index + 1,
                log.user ? log.user.username : "Sistema",
                log.event_type,
                log.request_path || log.description.substring(0, 20) + "...",
                log.request_method || "-",
                log.ip_address || "127.0.0.1",
                log.response_status || "-",
                new Date(log.timestamp).toLocaleString(),
            ];
            tableRows.push(logData);
        });

        // Use autoTable as a function, not a method of doc
        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: 25,
            theme: 'grid',
            headStyles: { fillColor: [44, 62, 80] }, // Dark Blue #2c3e50 (RGB: 44, 62, 80)
        });

        doc.save(`bitacora_sistema_${new Date().toISOString()}.pdf`);
    };

    const getFilteredLogs = () => {
        return logs.filter((log) => {
            if (!filterDateFrom && !filterDateTo) return true;
            const logDate = new Date(log.timestamp);
            const from = filterDateFrom ? new Date(filterDateFrom) : new Date(0);
            const to = filterDateTo ? new Date(filterDateTo) : new Date();
            to.setHours(23, 59, 59); // End of day
            return logDate >= from && logDate <= to;
        });
    };

    return (
        <div style={{ padding: "20px", backgroundColor: "#f5f7fa", minHeight: "100vh", fontFamily: "'Segoe UI', Roboto, Helvetica, Arial, sans-serif" }}>
            {/* Header */}
            <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <h2 style={{ color: "#2c3e50", margin: 0 }}>Registro de Bitácora</h2>
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <span style={{ color: '#7f8c8d' }}>Hola, Admin</span>
                </div>
            </header>

            {/* Control Panel (Filters & Export) */}
            <div style={{
                backgroundColor: "white",
                padding: "20px",
                borderRadius: "8px",
                marginBottom: "20px",
                boxShadow: "0 2px 5px rgba(0,0,0,0.05)",
                display: "flex",
                justifyContent: "space-between", // Space between filters and export
                alignItems: "center",
                flexWrap: "wrap",
                gap: "15px"
            }}>
                <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <label style={{ fontSize: '12px', color: '#7f8c8d', marginBottom: '4px' }}>Desde</label>
                        <input
                            type="date"
                            value={filterDateFrom}
                            onChange={(e) => setFilterDateFrom(e.target.value)}
                            style={inputStyle}
                        />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <label style={{ fontSize: '12px', color: '#7f8c8d', marginBottom: '4px' }}>Hasta</label>
                        <input
                            type="date"
                            value={filterDateTo}
                            onChange={(e) => setFilterDateTo(e.target.value)}
                            style={inputStyle}
                        />
                    </div>
                </div>

                <button
                    onClick={handleExportPDF}
                    style={{
                        padding: "10px 20px",
                        backgroundColor: "#2c3e50", // Dark Blue
                        color: "white",
                        border: "none",
                        borderRadius: "4px",
                        cursor: "pointer",
                        fontWeight: "bold",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px"
                    }}
                >
                    ⬇ EXPORTAR PDF
                </button>
            </div>

            {/* Table */}
            <div style={{ backgroundColor: "white", borderRadius: "8px", overflow: "hidden", boxShadow: "0 2px 5px rgba(0,0,0,0.05)" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
                    <thead style={{ backgroundColor: "#2c3e50", color: "white" }}>
                        <tr>
                            <th style={thStyle}>#</th>
                            <th style={thStyle}>Usuario</th>
                            <th style={thStyle}>Acción</th>
                            <th style={thStyle}>Ruta</th>
                            <th style={thStyle}>Método</th>
                            <th style={thStyle}>IP</th>
                            <th style={thStyle}>Estado</th>
                            <th style={thStyle}>Fecha</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="8" style={{ padding: "30px", textAlign: "center", color: "#7f8c8d" }}>Cargando registros...</td></tr>
                        ) : getFilteredLogs().length === 0 ? (
                            <tr><td colSpan="8" style={{ padding: "30px", textAlign: "center", color: "#7f8c8d" }}>No se encontraron registros en este rango de fechas.</td></tr>
                        ) : (
                            getFilteredLogs().map((log, index) => (
                                <tr key={log.id} style={{ borderBottom: "1px solid #ecf0f1" }}>
                                    <td style={tdStyle}><b>{index + 1}</b></td>
                                    <td style={tdStyle}>{log.user ? log.user.username : "Sistema"}</td>
                                    <td style={tdStyle}>
                                        <span style={{ fontWeight: 'bold', color: '#2d3436' }}>
                                            {log.event_type}
                                        </span>
                                    </td>
                                    <td style={tdStyle} title={log.request_path || log.description}>
                                        {log.request_path ?
                                            (log.request_path.length > 30 ? log.request_path.substring(0, 30) + '...' : log.request_path)
                                            : (log.description.length > 30 ? log.description.substring(0, 30) + '...' : log.description)
                                        }
                                    </td>
                                    <td style={tdStyle}>{log.request_method || "AUTO"}</td>
                                    <td style={tdStyle}>{log.ip_address || "127.0.0.1"}</td>
                                    <td style={tdStyle}>
                                        {log.response_status ? (
                                            <span style={{
                                                color: log.response_status === 200 || log.response_status === 201 ? '#00b894' : '#d63031',
                                                fontWeight: 'bold'
                                            }}>
                                                {log.response_status}
                                            </span>
                                        ) : "-"}
                                    </td>
                                    <td style={tdStyle}>{new Date(log.timestamp).toLocaleString()}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

const inputStyle = {
    padding: "8px 10px",
    borderRadius: "4px",
    border: "1px solid #dfe6e9",
    outline: "none",
    color: "#2d3436"
};

const thStyle = {
    padding: "15px",
    textAlign: "left",
    fontWeight: "600",
    textTransform: "uppercase",
    fontSize: "12px",
    letterSpacing: "0.5px"
};

const tdStyle = {
    padding: "12px 15px",
    color: "#2d3436"
};
