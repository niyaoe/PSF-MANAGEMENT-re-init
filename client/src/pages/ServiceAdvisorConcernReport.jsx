
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";
import "./ServiceAdvisorConcernReport.css";

const ServiceAdvisorConcernReport = () => {
    const [branches, setBranches] = useState([]);
    const [advisers, setAdvisers] = useState([]);
    const [rows, setRows] = useState([]);
    const [adviserTotals, setAdviserTotals] = useState({});
    const [grandTotal, setGrandTotal] = useState(0);

    const [branchId, setBranchId] = useState("");
    const [dateField, setDateField] = useState("billDate");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");

    const [filtersOpen, setFiltersOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchReport = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const params = {
                dateField,
            };

            if (branchId) params.branchId = branchId;
            if (fromDate) params.fromDate = fromDate;
            if (toDate) params.toDate = toDate;

            const response = await api.get(
                "/psf/service-advisor-concern-report",
                { params }
            );

            const data = response.data;

            setBranches(data.branches || []);
            setAdvisers(data.advisers || []);
            setRows(data.rows || []);
            setAdviserTotals(data.adviserTotals || {});
            setGrandTotal(Number(data.grandTotal) || 0);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load service adviser concern report."
            );
        } finally {
            setLoading(false);
        }
    }, [branchId, dateField, fromDate, toDate]);

    useEffect(() => {
        fetchReport();
    }, [fetchReport]);

    const clearFilters = () => {
        setBranchId("");
        setDateField("billDate");
        setFromDate("");
        setToDate("");
    };

    const activeFilters = [
        branchId,
        dateField !== "billDate" ? dateField : "",
        fromDate,
        toDate,
    ].filter(Boolean).length;

    const formatNumber = (value) =>
        Number(value || 0).toLocaleString("en-IN");

    return (
        <main className="sa-report-page">
            {/* Toolbar */}
            <div className="sa-aero-toolbar">
                <div className="sa-aero-toolbar-left">
                    <span className="sa-aero-app-icon">▤</span>

                    <div className="sa-aero-toolbar-title">
                        <strong>Service Adviser Concern Report</strong>
                        <span>Concern-wise adviser summary</span>
                    </div>
                </div>

                <div className="sa-aero-toolbar-right">
                    <div className="sa-aero-total">
                        <span>Grand Total</span>
                        <strong>
                            {formatNumber(grandTotal)}
                        </strong>
                    </div>

                    <button
                        type="button"
                        className={`sa-aero-button sa-aero-filter-toggle ${
                            filtersOpen ? "active" : ""
                        }`}
                        onClick={() => setFiltersOpen((prev) => !prev)}
                        aria-expanded={filtersOpen}
                    >
                        <span>☷</span>
                        Filters

                        {activeFilters > 0 && (
                            <span className="sa-aero-filter-count">
                                {activeFilters}
                            </span>
                        )}

                        <span className="sa-aero-chevron">
                            {filtersOpen ? "▲" : "▼"}
                        </span>
                    </button>

                    <button
                        type="button"
                        className="sa-aero-button"
                        onClick={fetchReport}
                        disabled={loading}
                    >
                        ↻ Refresh
                    </button>
                </div>
            </div>

            {/* Collapsible Filters */}
            <section
                className={`sa-aero-filter-wrap ${
                    filtersOpen ? "expanded" : ""
                }`}
                aria-hidden={!filtersOpen}
            >
                <div className="sa-aero-filter-inner">
                    {/* Branch */}
                    <div className="sa-aero-filter-field">
                        <label htmlFor="sa-report-branch">
                            Branch
                        </label>

                        <select
                            id="sa-report-branch"
                            value={branchId}
                            onChange={(event) =>
                                setBranchId(event.target.value)
                            }
                            disabled={!filtersOpen}
                        >
                            <option value="">
                                All accessible branches
                            </option>

                            {branches.map((branch) => (
                                <option
                                    key={branch._id}
                                    value={branch._id}
                                >
                                    {branch.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Date field switch */}
                    <div className="sa-aero-filter-field sa-aero-date-field">
                        <label>Date type</label>

                        <div className="sa-aero-date-switch">
                            <button
                                type="button"
                                className={
                                    dateField === "billDate" ? "active" : ""
                                }
                                onClick={() => setDateField("billDate")}
                                disabled={!filtersOpen}
                            >
                                Bill Date
                            </button>

                            <button
                                type="button"
                                className={
                                    dateField === "callDate" ? "active" : ""
                                }
                                onClick={() => setDateField("callDate")}
                                disabled={!filtersOpen}
                            >
                                Call Date
                            </button>
                        </div>
                    </div>

                    {/* From date */}
                    <div className="sa-aero-filter-field">
                        <label htmlFor="sa-report-from-date">
                            {dateField === "billDate"
                                ? "Bill date from"
                                : "Call date from"}
                        </label>

                        <input
                            id="sa-report-from-date"
                            type="date"
                            value={fromDate}
                            max={toDate || undefined}
                            onChange={(event) =>
                                setFromDate(event.target.value)
                            }
                            disabled={!filtersOpen}
                        />
                    </div>

                    {/* To date */}
                    <div className="sa-aero-filter-field">
                        <label htmlFor="sa-report-to-date">
                            {dateField === "billDate"
                                ? "Bill date to"
                                : "Call date to"}
                        </label>

                        <input
                            id="sa-report-to-date"
                            type="date"
                            value={toDate}
                            min={fromDate || undefined}
                            onChange={(event) =>
                                setToDate(event.target.value)
                            }
                            disabled={!filtersOpen}
                        />
                    </div>

                    {/* Filter actions */}
                    <div className="sa-aero-filter-actions">
                        <button
                            type="button"
                            className="sa-aero-button"
                            onClick={clearFilters}
                            disabled={!filtersOpen}
                        >
                            Reset
                        </button>

                        <button
                            type="button"
                            className="sa-aero-button primary"
                            onClick={fetchReport}
                            disabled={!filtersOpen || loading}
                        >
                            Apply Filters
                        </button>
                    </div>
                </div>
            </section>

            {/* Error */}
            {error && (
                <div className="sa-aero-error" role="alert">
                    <span>{error}</span>

                    <button
                        type="button"
                        className="sa-aero-button"
                        onClick={fetchReport}
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Report Table */}
            <section className="sa-aero-table-panel">
                {loading ? (
                    <div className="sa-aero-loading">
                        <span className="sa-aero-spinner" />
                        Loading service adviser report...
                    </div>
                ) : (
                    <div className="sa-aero-table-scroll">
                        <table className="sa-adviser-table">
                            <thead>
                                <tr>
                                    <th className="sa-adviser-concern-heading">
                                        Concern
                                    </th>

                                    {advisers.map((adviser) => (
                                        <th
                                            key={adviser}
                                            title={adviser}
                                            className="sa-adviser-heading"
                                        >
                                            {adviser}
                                        </th>
                                    ))}

                                    <th className="sa-adviser-total-heading">
                                        Total
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {rows.map((row) => (
                                    <tr key={row._id}>
                                        <td className="sa-adviser-concern-name">
                                            {row.concern || "Unknown concern"}
                                        </td>

                                        {advisers.map((adviser) => (
                                            <td
                                                key={adviser}
                                                className="sa-adviser-count-cell"
                                            >
                                                {formatNumber(
                                                    row.adviserCounts?.[adviser]
                                                )}
                                            </td>
                                        ))}

                                        <td className="sa-adviser-row-total">
                                            {formatNumber(row.total)}
                                        </td>
                                    </tr>
                                ))}

                                {rows.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={advisers.length + 2}
                                            className="sa-adviser-empty"
                                        >
                                            No concern records found for these filters.
                                        </td>
                                    </tr>
                                )}

                                {rows.length > 0 && (
                                    <tr className="sa-adviser-grand-total-row">
                                        <td>Grand Total</td>

                                        {advisers.map((adviser) => (
                                            <td key={adviser}>
                                                {formatNumber(
                                                    adviserTotals?.[adviser]
                                                )}
                                            </td>
                                        ))}

                                        <td>
                                            {formatNumber(grandTotal)}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Bottom status bar */}
                <footer className="sa-aero-statusbar">
                    <span>{advisers.length} service advisers</span>
                    <span>{rows.length} concern rows</span>

                    <span className="sa-aero-status-total">
                        Total: {formatNumber(grandTotal)}
                    </span>
                </footer>
            </section>
        </main>
    );
};

export default ServiceAdvisorConcernReport;
