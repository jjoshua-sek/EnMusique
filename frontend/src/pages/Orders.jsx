import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../context/AlertContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './Orders.css';

const Orders = () => {
    const { user, isAuthenticated } = useAuth();
    const { showAlert, showConfirmAlert } = useAlert();
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [orderItems, setOrderItems] = useState([]);
    const [loadingItems, setLoadingItems] = useState(false);
    const [updatingStatus, setUpdatingStatus] = useState(false);

    useEffect(() => {
        if (!isAuthenticated()) {
            navigate('/login');
            return;
        }

        fetchOrders();
    }, [isAuthenticated, navigate, user?.id]);

    const fetchOrders = async () => {
        if (!user?.id) {
            console.error('User ID not available');
            return;
        }
        try {
            setLoading(true);
            const res = await axios.get(`http://localhost:8800/orders/user/${user.id}`, {
                headers: {
                    'user-id': user.id.toString()
                }
            });
            setOrders(res.data);
        } catch (err) {
            console.error('Error fetching orders:', err);
            showAlert(err.response?.data?.message || 'Failed to fetch orders');
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleString();
    };

    const handleOrderClick = async (order) => {
        if (!user?.id) {
            showAlert('You must be logged in to view order details');
            return;
        }
        setSelectedOrder(order);
        setLoadingItems(true);
        try {
            const res = await axios.get(`http://localhost:8800/orders/${order.id}/items`, {
                headers: {
                    'user-id': user.id.toString()
                }
            });
            setOrderItems(res.data);
        } catch (err) {
            console.error('Error fetching order items:', err);
            showAlert(err.response?.data?.message || 'Failed to fetch order items');
        } finally {
            setLoadingItems(false);
        }
    };

    const handleOrderReceived = async () => {
        if (!selectedOrder) return;

        if (!user?.id) {
            showAlert('You must be logged in to update order status');
            return;
        }

        showConfirmAlert(
            'Mark this order as received?',
            async () => {
                setUpdatingStatus(true);
                try {
                    const response = await axios.put(`http://localhost:8800/orders/${selectedOrder.id}/status`, {
                        status: 'received'
                    }, {
                        headers: {
                            'user-id': user.id.toString()
                        }
                    });
                    
                    // Update the order in the list
                    setOrders(prevOrders => 
                        prevOrders.map(order => 
                            order.id === selectedOrder.id 
                                ? { ...order, status: 'received', payment_status: 'paid' }
                                : order
                        )
                    );
                    
                    setSelectedOrder({ ...selectedOrder, status: 'received', payment_status: 'paid' });
                    showAlert('Order marked as received!');
                } catch (err) {
                    console.error('Error updating order status:', err);
                    const errorMessage = err.response?.data?.message || err.message || 'Failed to update order status';
                    showAlert(errorMessage);
                    
                    // If the error is about order not being shipped, show a helpful message
                    if (err.response?.data?.currentStatus) {
                        showAlert(`Order must be shipped first. Current status: ${err.response.data.currentStatus}`);
                    }
                } finally {
                    setUpdatingStatus(false);
                }
            }
        );
    };

    if (!isAuthenticated()) {
        return null;
    }

    return (
        <div className="orders-page">
            <div className="orders-banner">
                <h1 className="orders-banner-title">My Orders</h1>
            </div>
            
            <div className="orders-content-wrapper">
                <div className="orders-main-content">
                    {loading ? (
                        <div className="orders-loading">
                            <p>Loading orders...</p>
                        </div>
                    ) : orders.length === 0 ? (
                        <div className="orders-empty">
                            <div className="orders-section">
                                <h2 className="section-title">No Orders Yet</h2>
                                <p className="empty-message">You have no orders yet.</p>
                                <button onClick={() => navigate('/shop')} className="shop-btn">
                                    Start Shopping
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="orders-body">
                            <div className="orders-section">
                                <h2 className="section-title">Order History</h2>
                                <div className="orders-list">
                                    {orders.map((order) => (
                                        <div 
                                            key={order.id} 
                                            className="order-card"
                                            onClick={() => handleOrderClick(order)}
                                            style={{ cursor: 'pointer' }}
                                        >
                                            <div className="order-header">
                                                <div className="order-info">
                                                    <h3>Order #{order.order_number}</h3>
                                                    <p className="order-date">{formatDate(order.created_at)}</p>
                                                </div>
                                                <div className="order-status-badges">
                                                    <span className={`status-badge status-${order.status}`}>
                                                        {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                                                    </span>
                                                    <span className={`payment-badge payment-${order.payment_status}`}>
                                                        {order.payment_status === 'paid' ? 'Paid' : order.payment_status === 'pending' ? 'Pending' : order.payment_status}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="order-details">
                                                <div className="order-detail-row">
                                                    <span className="detail-label">Total Amount:</span>
                                                    <span className="detail-value">${parseFloat(order.total_amount).toFixed(2)}</span>
                                                </div>
                                                <div className="order-detail-row">
                                                    <span className="detail-label">Delivery Mode:</span>
                                                    <span className="detail-value">
                                                        {order.delivery_mode === 'pickup' ? 'In-store Pickup' : order.delivery_mode === 'standard' ? 'Standard Delivery' : order.delivery_mode}
                                                    </span>
                                                </div>
                                                {order.delivery_address && (
                                                    <div className="order-detail-row">
                                                        <span className="detail-label">Delivery Address:</span>
                                                        <span className="detail-value">{order.delivery_address}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Order Preview Modal */}
            {selectedOrder && (
                <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Order #{selectedOrder.order_number}</h2>
                            <button 
                                className="modal-close"
                                onClick={() => setSelectedOrder(null)}
                            >
                                ×
                            </button>
                        </div>
                        <div className="modal-body">

                            <div className="preview-order-info">
                            <div className="preview-info-row">
                                <span className="preview-label">Order Date:</span>
                                <span className="preview-value">{formatDate(selectedOrder.created_at)}</span>
                            </div>
                            <div className="preview-info-row">
                                <span className="preview-label">Status:</span>
                                <span className={`status-badge status-${selectedOrder.status}`}>
                                    {selectedOrder.status.charAt(0).toUpperCase() + selectedOrder.status.slice(1)}
                                </span>
                            </div>
                            <div className="preview-info-row">
                                <span className="preview-label">Payment:</span>
                                <span className={`payment-badge payment-${selectedOrder.payment_status}`}>
                                    {selectedOrder.payment_status === 'paid' ? 'Paid' : 'Pending'}
                                </span>
                            </div>
                            <div className="preview-info-row">
                                <span className="preview-label">Delivery Mode:</span>
                                <span className="preview-value">
                                    {selectedOrder.delivery_mode === 'pickup' ? 'In-store Pickup' : 'Standard Delivery'}
                                </span>
                            </div>
                            {selectedOrder.delivery_address && (
                                <div className="preview-info-row">
                                    <span className="preview-label">Address:</span>
                                    <span className="preview-value">{selectedOrder.delivery_address}</span>
                                </div>
                            )}
                        </div>

                        <div className="preview-items-section">
                            <h3>Order Items</h3>
                            {loadingItems ? (
                                <p>Loading items...</p>
                            ) : orderItems.length === 0 ? (
                                <p>No items found for this order.</p>
                            ) : (
                                <div className="preview-items-list">
                                    {orderItems.map((item) => {
                                        const itemName = item.album_name || item.instrument_name;
                                        const itemImage = item.album_id 
                                            ? `http://localhost:8800/albumCovers/${item.album_image}`
                                            : `http://localhost:8800/instrumentImages/${item.instrument_image}`;
                                        
                                        return (
                                            <div key={item.id} className="preview-item">
                                                <img src={itemImage} alt={itemName} className="preview-item-image" />
                                                <div className="preview-item-details">
                                                    <h4>{itemName}</h4>
                                                    <p>Quantity: {item.quantity}</p>
                                                    <p>Price: ${parseFloat(item.price_at_purchase).toFixed(2)} each</p>
                                                    <p className="preview-item-subtotal">Subtotal: ${parseFloat(item.subtotal).toFixed(2)}</p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="preview-total">
                            <span className="preview-total-label">Total:</span>
                            <span className="preview-total-value">${parseFloat(selectedOrder.total_amount).toFixed(2)}</span>
                        </div>

                            {selectedOrder.status === 'shipped' && (
                                <div className="modal-actions">
                                    <button
                                        className="modal-btn primary"
                                        onClick={handleOrderReceived}
                                        disabled={updatingStatus || !user?.id}
                                    >
                                        {updatingStatus ? 'Processing...' : 'Mark as Received'}
                                    </button>
                                    {!user?.id && (
                                        <p style={{ color: '#f44336', fontSize: '0.875rem', marginTop: '10px' }}>
                                            You must be logged in to update order status.
                                        </p>
                                    )}
                                </div>
                            )}
                            {selectedOrder.status === 'pending' && (
                                <div className="modal-actions">
                                    <p style={{ color: '#b9bbbe', fontSize: '0.875rem', textAlign: 'center', width: '100%' }}>
                                        Your order is pending. It will be shipped soon.
                                    </p>
                                </div>
                            )}
                            {selectedOrder.status === 'received' && (
                                <div className="modal-actions">
                                    <p style={{ color: '#4CAF50', fontSize: '0.875rem', textAlign: 'center', width: '100%' }}>
                                        ✓ Order has been received and payment is complete.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Orders;

