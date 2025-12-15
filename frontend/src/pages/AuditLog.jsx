import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../context/AlertContext';
import { useNavigate } from 'react-router-dom';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title } from 'chart.js';
import { Pie, Bar } from 'react-chartjs-2';
import './AuditLog.css';

// Register Chart.js components
ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

const AuditLog = () => {
    const { user, isAdmin } = useAuth();
    const { showAlert } = useAlert();
    const navigate = useNavigate();
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [orders, setOrders] = useState([]);
    const [ordersLoading, setOrdersLoading] = useState(true);
    const [stats, setStats] = useState([]);
    const [salesStats, setSalesStats] = useState(null);
    const [salesLoading, setSalesLoading] = useState(true);
    const [updatingOrderStatus, setUpdatingOrderStatus] = useState({});
    const [filters, setFilters] = useState({
        actionType: '',
        userId: '',
        startDate: '',
        endDate: ''
    });
    const [page, setPage] = useState(0);
    const [limit] = useState(50);

    // Redirect if not admin
    useEffect(() => {
        if (!isAdmin()) {
            navigate('/');
        }
    }, [isAdmin, navigate]);

    const fetchLogs = useCallback(async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams({
                limit: limit.toString(),
                offset: (page * limit).toString(),
            });

            if (filters.actionType) params.append('actionType', filters.actionType);
            if (filters.userId) params.append('userId', filters.userId);
            if (filters.startDate) params.append('startDate', filters.startDate);
            if (filters.endDate) params.append('endDate', filters.endDate);

            const res = await axios.get(`http://localhost:8800/audit-logs?${params.toString()}`, {
                headers: {
                    'user-id': user?.id
                }
            });
            setLogs(res.data);
        } catch (err) {
            console.error('Error fetching audit logs:', err);
            showAlert(err.response?.data?.message || 'Failed to fetch audit logs');
        } finally {
            setLoading(false);
        }
    }, [user?.id, filters, page, limit]);

    const fetchStats = useCallback(async () => {
        try {
            const res = await axios.get('http://localhost:8800/audit-logs/stats', {
                headers: {
                    'user-id': user?.id
                }
            });
            setStats(res.data);
        } catch (err) {
            console.error('Error fetching audit stats:', err);
        }
    }, [user?.id]);

    const fetchSalesStats = useCallback(async () => {
        try {
            setSalesLoading(true);
            const params = new URLSearchParams();
            if (filters.startDate) params.append('startDate', filters.startDate);
            if (filters.endDate) params.append('endDate', filters.endDate);
            
            const res = await axios.get(`http://localhost:8800/sales/stats?${params.toString()}`, {
                headers: {
                    'user-id': user?.id
                }
            });
            setSalesStats(res.data);
        } catch (err) {
            console.error('Error fetching sales stats:', err);
        } finally {
            setSalesLoading(false);
        }
    }, [user?.id, filters.startDate, filters.endDate]);

    const fetchOrders = useCallback(async () => {
        try {
            setOrdersLoading(true);
            const res = await axios.get('http://localhost:8800/orders', {
                headers: {
                    'user-id': user?.id
                }
            });
            setOrders(res.data);
        } catch (err) {
            console.error('Error fetching orders:', err);
            showAlert(err.response?.data?.message || 'Failed to fetch orders');
        } finally {
            setOrdersLoading(false);
        }
    }, [user?.id]);

    useEffect(() => {
        if (isAdmin()) {
            fetchLogs();
            fetchStats();
            fetchOrders();
            fetchSalesStats();
        }
    }, [isAdmin, fetchLogs, fetchStats, fetchOrders, fetchSalesStats]);

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({
            ...prev,
            [name]: value
        }));
        setPage(0); // Reset to first page when filters change
    };

    const clearFilters = () => {
        setFilters({
            actionType: '',
            userId: '',
            startDate: '',
            endDate: ''
        });
        setPage(0);
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleString();
    };

    const handleOrderStatusUpdate = async (orderId, newStatus) => {
        setUpdatingOrderStatus(prev => ({ ...prev, [orderId]: true }));
        try {
            await axios.put(`http://localhost:8800/orders/${orderId}/status/admin`, {
                status: newStatus
            }, {
                headers: {
                    'user-id': user?.id
                }
            });
            
            // Update the order in the list
            setOrders(prevOrders => 
                prevOrders.map(order => 
                    order.id === orderId 
                        ? { ...order, status: newStatus }
                        : order
                )
            );
            
            showAlert(`Order status updated to ${newStatus} successfully!`);
            fetchOrders(); // Refresh orders to get updated data
        } catch (err) {
            console.error('Error updating order status:', err);
            showAlert(err.response?.data?.message || 'Failed to update order status');
        } finally {
            setUpdatingOrderStatus(prev => ({ ...prev, [orderId]: false }));
        }
    };

    const getActionTypeLabel = (actionType) => {
        const labels = {
            'user_registration': 'User Registration',
            'user_deletion': 'User Deletion',
            'role_change': 'Role Change',
            'admin_created': 'Admin Created',
            'order_created': 'Order Created',
            'order_updated': 'Order Updated',
            'order_cancelled': 'Order Cancelled',
            'product_added': 'Product Added',
            'product_updated': 'Product Updated',
            'product_deleted': 'Product Deleted',
            'instrument_added': 'Instrument Added',
            'profile_updated': 'Profile Updated',
            'account_deactivated': 'Account Deactivated',
            'payment_status_updated': 'Payment Status Updated'
        };
        return labels[actionType] || actionType;
    };

    // Prepare chart data
    const chartData = useMemo(() => {
        if (!stats || stats.length === 0) return null;

        const labels = stats.map(stat => getActionTypeLabel(stat.action_type));
        const counts = stats.map(stat => stat.count);
        const total = counts.reduce((sum, count) => sum + count, 0);

        // Color palette for charts
        const colors = [
            '#4CAF50', // Green
            '#2196F3', // Blue
            '#FF9800', // Orange
            '#9C27B0', // Purple
            '#f44336', // Red
            '#00BCD4', // Cyan
            '#E91E63', // Pink
            '#607D8B', // Blue Grey
            '#FFC107', // Amber
            '#795548', // Brown
            '#3F51B5', // Indigo
            '#009688', // Teal
            '#FF5722', // Deep Orange
            '#8BC34A'  // Light Green
        ];

        return {
            labels,
            datasets: [{
                label: 'Number of Actions',
                data: counts,
                backgroundColor: colors.slice(0, labels.length),
                borderColor: colors.slice(0, labels.length).map(color => color + 'DD'),
                borderWidth: 2
            }],
            total
        };
    }, [stats]);

    // Pie chart options
    const pieChartOptions = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'right',
                labels: {
                    padding: 15,
                    font: {
                        size: 12,
                        family: '"Helvetica Neue", Helvetica, Arial, sans-serif'
                    },
                    generateLabels: (chart) => {
                        const data = chart.data;
                        if (data.labels.length && data.datasets.length && chartData) {
                            return data.labels.map((label, i) => {
                                const value = data.datasets[0].data[i];
                                const total = chartData.total;
                                const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                                return {
                                    text: `${label} (${value} - ${percentage}%)`,
                                    fillStyle: data.datasets[0].backgroundColor[i],
                                    strokeStyle: data.datasets[0].borderColor[i],
                                    lineWidth: data.datasets[0].borderWidth,
                                    hidden: false,
                                    index: i
                                };
                            });
                        }
                        return [];
                    }
                }
            },
            tooltip: {
                callbacks: {
                    label: (context) => {
                        const label = context.label || '';
                        const value = context.parsed || 0;
                        if (chartData && chartData.total > 0) {
                            const percentage = ((value / chartData.total) * 100).toFixed(1);
                            return `${label}: ${value} (${percentage}%)`;
                        }
                        return `${label}: ${value}`;
                    }
                }
            }
        }
    }), [chartData]);

    // Bar chart options
    const barChartOptions = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: false
            },
            title: {
                display: true,
                text: 'Action Types Distribution',
                font: {
                    size: 16,
                    family: '"Helvetica Neue", Helvetica, Arial, sans-serif'
                },
                padding: {
                    top: 10,
                    bottom: 20
                }
            },
            tooltip: {
                callbacks: {
                    label: (context) => {
                        const value = context.parsed.y || 0;
                        if (chartData && chartData.total > 0) {
                            const percentage = ((value / chartData.total) * 100).toFixed(1);
                            return `Count: ${value} (${percentage}%)`;
                        }
                        return `Count: ${value}`;
                    }
                }
            }
        },
        scales: {
            y: {
                beginAtZero: true,
                ticks: {
                    stepSize: 1,
                    font: {
                        family: '"Helvetica Neue", Helvetica, Arial, sans-serif'
                    }
                },
                grid: {
                    color: 'rgba(0, 0, 0, 0.1)'
                }
            },
            x: {
                ticks: {
                    font: {
                        family: '"Helvetica Neue", Helvetica, Arial, sans-serif',
                        size: 11
                    },
                    maxRotation: 45,
                    minRotation: 45
                },
                grid: {
                    display: false
                }
            }
        }
    }), [chartData]);

    if (!isAdmin()) {
        return null;
    }

    if (loading && logs.length === 0) {
        return <div className="audit-log-container"><p>Loading audit logs...</p></div>;
    }

    return (
        <div className="audit-log-container">
            <div className="audit-log-header">
                <h1>Audit Log</h1>
            </div>

            {stats.length > 0 && (
                <div className="audit-stats">
                    <h2>Statistics</h2>
                    
                    {/* Summary Cards */}
                    <div className="stats-grid">
                        {stats.map((stat) => (
                            <div key={stat.action_type} className="stat-item">
                                <span className="stat-label">{getActionTypeLabel(stat.action_type)}</span>
                                <span className="stat-count">{stat.count}</span>
                            </div>
                        ))}
                    </div>

                    {/* Charts Section */}
                    {chartData && (
                        <div className="charts-container">
                            <div className="chart-wrapper">
                                <h3>Action Types Distribution (Pie Chart)</h3>
                                <div className="pie-chart-container">
                                    <Pie data={chartData} options={pieChartOptions} />
                                </div>
                            </div>
                            
                            <div className="chart-wrapper">
                                <h3>Action Types Comparison (Bar Chart)</h3>
                                <div className="bar-chart-container">
                                    <Bar data={chartData} options={barChartOptions} />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Total Summary */}
                    {chartData && (
                        <div className="stats-summary">
                            <div className="summary-card">
                                <span className="summary-label">Total Actions</span>
                                <span className="summary-value">{chartData.total}</span>
                            </div>
                            <div className="summary-card">
                                <span className="summary-label">Action Types</span>
                                <span className="summary-value">{stats.length}</span>
                            </div>
                            <div className="summary-card">
                                <span className="summary-label">Most Common</span>
                                <span className="summary-value">
                                    {stats.length > 0 ? getActionTypeLabel(stats[0].action_type) : 'N/A'}
                                </span>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Sales Statistics Section */}
            {salesStats && salesStats.overall && (
                <div className="sales-stats">
                    <h2>Sales Statistics</h2>
                    
                    {/* Key Metrics Cards */}
                    <div className="sales-metrics-grid">
                        <div className="sales-metric-card revenue">
                            <div className="metric-icon">💰</div>
                            <div className="metric-content">
                                <span className="metric-label">Total Revenue</span>
                                <span className="metric-value">${salesStats.overall.totalRevenue.toFixed(2)}</span>
                            </div>
                        </div>
                        
                        <div className="sales-metric-card orders">
                            <div className="metric-icon">📦</div>
                            <div className="metric-content">
                                <span className="metric-label">Total Orders</span>
                                <span className="metric-value">{salesStats.overall.totalOrders}</span>
                            </div>
                        </div>
                        
                        <div className="sales-metric-card average">
                            <div className="metric-icon">📊</div>
                            <div className="metric-content">
                                <span className="metric-label">Average Order Value</span>
                                <span className="metric-value">${salesStats.overall.averageOrderValue.toFixed(2)}</span>
                            </div>
                        </div>
                        
                        <div className="sales-metric-card paid">
                            <div className="metric-icon">✅</div>
                            <div className="metric-content">
                                <span className="metric-label">Paid Revenue</span>
                                <span className="metric-value">${salesStats.overall.paidRevenue.toFixed(2)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Status Breakdown */}
                    <div className="sales-breakdown">
                        <div className="breakdown-section">
                            <h3>Orders by Status</h3>
                            <div className="breakdown-grid">
                                <div className="breakdown-item">
                                    <span className="breakdown-label">Pending</span>
                                    <span className="breakdown-value">{salesStats.overall.pendingStatus}</span>
                                </div>
                                <div className="breakdown-item">
                                    <span className="breakdown-label">Shipped</span>
                                    <span className="breakdown-value">{salesStats.overall.shippedStatus}</span>
                                </div>
                                <div className="breakdown-item">
                                    <span className="breakdown-label">Received</span>
                                    <span className="breakdown-value">{salesStats.overall.receivedStatus}</span>
                                </div>
                                <div className="breakdown-item">
                                    <span className="breakdown-label">Cancelled</span>
                                    <span className="breakdown-value">{salesStats.overall.cancelledStatus}</span>
                                </div>
                            </div>
                        </div>

                        <div className="breakdown-section">
                            <h3>Payment Status</h3>
                            <div className="breakdown-grid">
                                <div className="breakdown-item">
                                    <span className="breakdown-label">Paid Orders</span>
                                    <span className="breakdown-value">{salesStats.overall.paidOrders}</span>
                                </div>
                                <div className="breakdown-item">
                                    <span className="breakdown-label">Pending Payment</span>
                                    <span className="breakdown-value">{salesStats.overall.pendingOrders}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Sales Charts */}
                    {salesStats.byStatus && salesStats.byStatus.length > 0 && (
                        <div className="sales-charts-container">
                            <div className="chart-wrapper">
                                <h3>Revenue by Order Status</h3>
                                <div className="bar-chart-container">
                                    <Bar 
                                        data={{
                                            labels: salesStats.byStatus.map(s => s.status.charAt(0).toUpperCase() + s.status.slice(1)),
                                            datasets: [{
                                                label: 'Revenue ($)',
                                                data: salesStats.byStatus.map(s => parseFloat(s.revenue) || 0),
                                                backgroundColor: ['#FF9800', '#2196F3', '#4CAF50', '#f44336'],
                                                borderColor: ['#FF9800', '#2196F3', '#4CAF50', '#f44336'],
                                                borderWidth: 2
                                            }]
                                        }}
                                        options={{
                                            responsive: true,
                                            maintainAspectRatio: false,
                                            plugins: {
                                                legend: { display: false },
                                                tooltip: {
                                                    callbacks: {
                                                        label: (context) => `$${context.parsed.y.toFixed(2)}`
                                                    }
                                                }
                                            },
                                            scales: {
                                                y: {
                                                    beginAtZero: true,
                                                    ticks: {
                                                        callback: (value) => `$${value.toFixed(0)}`
                                                    }
                                                }
                                            }
                                        }}
                                    />
                                </div>
                            </div>

                            {salesStats.byPayment && salesStats.byPayment.length > 0 && (
                                <div className="chart-wrapper">
                                    <h3>Revenue by Payment Status</h3>
                                    <div className="pie-chart-container">
                                        <Pie 
                                            data={{
                                                labels: salesStats.byPayment.map(p => p.payment_status.charAt(0).toUpperCase() + p.payment_status.slice(1)),
                                                datasets: [{
                                                    data: salesStats.byPayment.map(p => parseFloat(p.revenue) || 0),
                                                    backgroundColor: ['#4CAF50', '#FF9800'],
                                                    borderColor: ['#4CAF50', '#FF9800'],
                                                    borderWidth: 2
                                                }]
                                            }}
                                            options={{
                                                responsive: true,
                                                maintainAspectRatio: false,
                                                plugins: {
                                                    legend: { position: 'right' },
                                                    tooltip: {
                                                        callbacks: {
                                                            label: (context) => {
                                                                const label = context.label || '';
                                                                const value = context.parsed || 0;
                                                                const total = salesStats.byPayment.reduce((sum, p) => sum + (parseFloat(p.revenue) || 0), 0);
                                                                const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                                                                return `${label}: $${value.toFixed(2)} (${percentage}%)`;
                                                            }
                                                        }
                                                    }
                                                }
                                            }}
                                        />
                                    </div>
                                </div>
                            )}

                            {salesStats.byDelivery && salesStats.byDelivery.length > 0 && (
                                <div className="chart-wrapper">
                                    <h3>Revenue by Delivery Mode</h3>
                                    <div className="pie-chart-container">
                                        <Pie 
                                            data={{
                                                labels: salesStats.byDelivery.map(d => {
                                                    const mode = d.delivery_mode;
                                                    return mode === 'pickup' ? 'In-Store Pickup' : 
                                                           mode === 'standard' ? 'Standard Delivery' : 
                                                           mode.charAt(0).toUpperCase() + mode.slice(1);
                                                }),
                                                datasets: [{
                                                    data: salesStats.byDelivery.map(d => parseFloat(d.revenue) || 0),
                                                    backgroundColor: ['#9C27B0', '#2196F3'],
                                                    borderColor: ['#9C27B0', '#2196F3'],
                                                    borderWidth: 2
                                                }]
                                            }}
                                            options={{
                                                responsive: true,
                                                maintainAspectRatio: false,
                                                plugins: {
                                                    legend: { position: 'right' },
                                                    tooltip: {
                                                        callbacks: {
                                                            label: (context) => {
                                                                const label = context.label || '';
                                                                const value = context.parsed || 0;
                                                                const total = salesStats.byDelivery.reduce((sum, d) => sum + (parseFloat(d.revenue) || 0), 0);
                                                                const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                                                                return `${label}: $${value.toFixed(2)} (${percentage}%)`;
                                                            }
                                                        }
                                                    }
                                                }
                                            }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Daily Sales Chart */}
                    {salesStats.dailySales && salesStats.dailySales.length > 0 && (
                        <div className="chart-wrapper full-width">
                            <h3>Daily Sales (Last 30 Days)</h3>
                            <div className="bar-chart-container">
                                <Bar 
                                    data={{
                                        labels: salesStats.dailySales.map(d => new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
                                        datasets: [
                                            {
                                                label: 'Revenue ($)',
                                                data: salesStats.dailySales.map(d => parseFloat(d.revenue) || 0),
                                                backgroundColor: '#2196F3',
                                                borderColor: '#2196F3',
                                                borderWidth: 2,
                                                yAxisID: 'y'
                                            },
                                            {
                                                label: 'Orders',
                                                data: salesStats.dailySales.map(d => parseInt(d.orders) || 0),
                                                backgroundColor: '#FF9800',
                                                borderColor: '#FF9800',
                                                borderWidth: 2,
                                                yAxisID: 'y1'
                                            }
                                        ]
                                    }}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: false,
                                        plugins: {
                                            legend: { display: true },
                                            tooltip: {
                                                callbacks: {
                                                    label: (context) => {
                                                        if (context.datasetIndex === 0) {
                                                            return `Revenue: $${context.parsed.y.toFixed(2)}`;
                                                        }
                                                        return `Orders: ${context.parsed.y}`;
                                                    }
                                                }
                                            }
                                        },
                                        scales: {
                                            y: {
                                                type: 'linear',
                                                display: true,
                                                position: 'left',
                                                beginAtZero: true,
                                                ticks: {
                                                    callback: (value) => `$${value.toFixed(0)}`
                                                },
                                                title: {
                                                    display: true,
                                                    text: 'Revenue ($)'
                                                }
                                            },
                                            y1: {
                                                type: 'linear',
                                                display: true,
                                                position: 'right',
                                                beginAtZero: true,
                                                ticks: {
                                                    stepSize: 1
                                                },
                                                title: {
                                                    display: true,
                                                    text: 'Orders'
                                                },
                                                grid: {
                                                    drawOnChartArea: false
                                                }
                                            }
                                        }
                                    }}
                                />
                            </div>
                        </div>
                    )}
                </div>
            )}

            {salesLoading && (
                <div className="sales-stats">
                    <h2>Sales Statistics</h2>
                    <p>Loading sales data...</p>
                </div>
            )}

            <div className="audit-filters">
                <h2>Filters</h2>
                <div className="filters-grid">
                    <div className="filter-group">
                        <label>Action Type:</label>
                        <select
                            name="actionType"
                            value={filters.actionType}
                            onChange={handleFilterChange}
                        >
                            <option value="">All</option>
                            <option value="user_registration">User Registration</option>
                            <option value="user_deletion">User Deletion</option>
                            <option value="role_change">Role Change</option>
                            <option value="admin_created">Admin Created</option>
                            <option value="order_created">Order Created</option>
                            <option value="order_updated">Order Updated</option>
                            <option value="order_cancelled">Order Cancelled</option>
                            <option value="product_added">Product Added</option>
                            <option value="product_updated">Product Updated</option>
                            <option value="product_deleted">Product Deleted</option>
                        </select>
                    </div>

                    <div className="filter-group">
                        <label>User ID:</label>
                        <input
                            type="number"
                            name="userId"
                            value={filters.userId}
                            onChange={handleFilterChange}
                            placeholder="User ID"
                        />
                    </div>

                    <div className="filter-group">
                        <label>Start Date:</label>
                        <input
                            type="date"
                            name="startDate"
                            value={filters.startDate}
                            onChange={handleFilterChange}
                        />
                    </div>

                    <div className="filter-group">
                        <label>End Date:</label>
                        <input
                            type="date"
                            name="endDate"
                            value={filters.endDate}
                            onChange={handleFilterChange}
                        />
                    </div>

                    <div className="filter-group">
                        <button onClick={clearFilters} className="clear-filters-btn">Clear Filters</button>
                    </div>
                </div>
            </div>

            <div className="audit-logs-table-container">
                <table className="audit-logs-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Action</th>
                            <th>User</th>
                            <th>Target User</th>
                            <th>Description</th>
                            <th>IP Address</th>
                            <th>Date</th>
                        </tr>
                    </thead>
                    <tbody>
                        {logs.length === 0 ? (
                            <tr>
                                <td colSpan="7" className="no-logs">No audit logs found</td>
                            </tr>
                        ) : (
                            logs.map((log) => (
                                <tr key={log.id}>
                                    <td>{log.id}</td>
                                    <td>
                                        <span className={`action-badge action-${log.action_type}`}>
                                            {getActionTypeLabel(log.action_type)}
                                        </span>
                                    </td>
                                    <td>
                                        {log.user_email ? (
                                            <span>{log.user_email}<br /><small>(ID: {log.user_id})</small></span>
                                        ) : (
                                            <span>System</span>
                                        )}
                                    </td>
                                    <td>
                                        {log.target_user_email ? (
                                            <span>{log.target_user_email}<br /><small>(ID: {log.target_user_id})</small></span>
                                        ) : (
                                            <span>-</span>
                                        )}
                                    </td>
                                    <td className="description-cell">{log.description}</td>
                                    <td>{log.ip_address || '-'}</td>
                                    <td>{formatDate(log.created_at)}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <div className="pagination">
                <button
                    onClick={() => setPage(prev => Math.max(0, prev - 1))}
                    disabled={page === 0}
                    className="page-btn"
                >
                    Previous
                </button>
                <span className="page-info">Page {page + 1}</span>
                <button
                    onClick={() => setPage(prev => prev + 1)}
                    disabled={logs.length < limit}
                    className="page-btn"
                >
                    Next
                </button>
            </div>

            {/* Order Log Section */}
            <div className="order-log-section">
                <div className="audit-log-header">
                    <h1>Order Log</h1>
                </div>

                {ordersLoading ? (
                    <div className="audit-logs-table-container">
                        <p>Loading orders...</p>
                    </div>
                ) : (
                    <div className="audit-logs-table-container">
                        <table className="audit-logs-table">
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Order Number</th>
                                    <th>User</th>
                                    <th>Total Amount</th>
                                    <th>Delivery Mode</th>
                                    <th>Payment Status</th>
                                    <th>Status</th>
                                    <th>Date</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" className="no-logs">No orders found</td>
                                    </tr>
                                ) : (
                                    orders.map((order) => (
                                        <tr key={order.id}>
                                            <td>{order.id}</td>
                                            <td>{order.order_number}</td>
                                            <td>
                                                {order.username ? (
                                                    <span>{order.username}<br /><small>({order.email})</small><br /><small>ID: {order.user_id}</small></span>
                                                ) : (
                                                    <span>User ID: {order.user_id}</span>
                                                )}
                                            </td>
                                            <td>${parseFloat(order.total_amount).toFixed(2)}</td>
                                            <td>
                                                <span className={`delivery-badge delivery-${order.delivery_mode}`}>
                                                    {order.delivery_mode === 'pickup' ? 'Pickup' : order.delivery_mode === 'standard' ? 'Standard Delivery' : order.delivery_mode}
                                                </span>
                                            </td>
                                            <td>
                                                <span className={`payment-badge payment-${order.payment_status}`}>
                                                    {order.payment_status === 'paid' ? 'Paid' : order.payment_status === 'pending' ? 'Pending' : order.payment_status}
                                                </span>
                                            </td>
                                            <td>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                    <span className={`status-badge status-${order.status}`}>
                                                        {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                                                    </span>
                                                    {order.status === 'pending' && (
                                                        <select
                                                            value={order.status}
                                                            onChange={(e) => handleOrderStatusUpdate(order.id, e.target.value)}
                                                            disabled={updatingOrderStatus[order.id]}
                                                            style={{
                                                                padding: '4px 8px',
                                                                borderRadius: '4px',
                                                                border: '1px solid #ddd',
                                                                fontSize: '0.85rem',
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            <option value="pending">Pending</option>
                                                            <option value="shipped">Shipped</option>
                                                            <option value="cancelled">Cancelled</option>
                                                        </select>
                                                    )}
                                                    {order.status === 'shipped' && (
                                                        <select
                                                            value={order.status}
                                                            onChange={(e) => handleOrderStatusUpdate(order.id, e.target.value)}
                                                            disabled={updatingOrderStatus[order.id]}
                                                            style={{
                                                                padding: '4px 8px',
                                                                borderRadius: '4px',
                                                                border: '1px solid #ddd',
                                                                fontSize: '0.85rem',
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            <option value="shipped">Shipped</option>
                                                            <option value="received">Received</option>
                                                            <option value="cancelled">Cancelled</option>
                                                        </select>
                                                    )}
                                                </div>
                                            </td>
                                            <td>{formatDate(order.created_at)}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AuditLog;

