import React, { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import "./Visualization.css";

export default function Visualization({ headers, rows }) {
  const [xAxisKey, setXAxisKey] = useState("");
  const [yAxisKey, setYAxisKey] = useState("");
  const [aggregation, setAggregation] = useState("sum");
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    if (xAxisKey && yAxisKey) {
      const xIndex = headers.indexOf(xAxisKey);
      const yIndex = headers.indexOf(yAxisKey);

      const grouped = {};

      for (const row of rows) {
        const xVal = row[xIndex];
        const yVal = parseFloat(row[yIndex]);

        if (!xVal || isNaN(yVal)) continue;

        if (!grouped[xVal]) grouped[xVal] = [];
        grouped[xVal].push(yVal);
      }

      const aggregated = Object.entries(grouped).map(([key, values]) => {
        let aggValue;
        if (aggregation === "sum") {
          aggValue = values.reduce((a, b) => a + b, 0);
        } else if (aggregation === "avg") {
          aggValue = values.reduce((a, b) => a + b, 0) / values.length;
        } else {
          aggValue = values.length;
        }

        return { [xAxisKey]: key, [yAxisKey]: aggValue };
      });

      setChartData(aggregated);
    }
  }, [xAxisKey, yAxisKey, headers, rows, aggregation]);

  return (
    <div style={{ display: "flex", justifyContent: "space-between"}}>
      <h3 className="">Visualization</h3>
      <div className="visualization-box-container">
        <div className="filters-inline">
          <select
            className="filter-dropdown-select"
            onChange={(e) => setXAxisKey(e.target.value)}
            value={xAxisKey}
          >
            <option value="">X Axis</option>
            {headers.map((h, i) => (
              <option key={i} value={h}>
                {h}
              </option>
            ))}
          </select>

          <select
            className="filter-dropdown-select"
            onChange={(e) => setYAxisKey(e.target.value)}
            value={yAxisKey}
          >
            <option value="">Y Axis</option>
            {headers.map((h, i) => (
              <option key={i} value={h}>
                {h}
              </option>
            ))}
          </select>

          <select
            className="filter-dropdown-select"
            onChange={(e) => setAggregation(e.target.value)}
            value={aggregation}
          >
            <option value="sum">Sum</option>
            <option value="avg">Average</option>
            <option value="count">Count</option>
          </select>
        </div>

        {xAxisKey && yAxisKey && chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={xAxisKey} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey={yAxisKey} fill="#3498db" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p style={{ color: "#999", marginTop: "20px" }}>
            Select columns to generate chart
          </p>
        )}
      </div>
      <span style={{width:"15%"}}></span>
    </div>
  );
}
