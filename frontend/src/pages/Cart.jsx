import React, { useState, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../context/AlertContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './Cart.css';

const Cart = () => {
    const { cartItems, refreshCart } = useCart();
    const { user, isAuthenticated } = useAuth();
    const { showAlert, showConfirmAlert } = useAlert();
    const navigate = useNavigate();
    const [selectedItems, setSelectedItems] = useState(new Set());
    const [quantities, setQuantities] = useState({});
    const [showCheckout, setShowCheckout] = useState(false);
    const [checkoutItems, setCheckoutItems] = useState([]);
    const [deliveryMode, setDeliveryMode] = useState('pickup'); // 'pickup' or 'delivery'
    const [paymentMode, setPaymentMode] = useState('cod'); // 'cod' or 'online'
    const [address, setAddress] = useState('');
    const [useMap, setUseMap] = useState(false);
    const [mapCoordinates, setMapCoordinates] = useState(null);
    const [loading, setLoading] = useState(false);
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    
    // Pickup address and contact details
    const pickupAddress = "123 Music Store Avenue, Metro Manila, Philippines";
    const pickupContact = "+63 912 345 6789";
    const pickupHours = "Monday-Saturday: 9:00 AM - 6:00 PM";

    useEffect(() => {
        if (!isAuthenticated()) {
            navigate('/login');
            return;
        }

        // Initialize quantities from cart items
        const initialQuantities = {};
        cartItems.forEach(item => {
            initialQuantities[item.id] = item.quantity;
        });
        setQuantities(initialQuantities);

        // Load user's saved address if available
        if (user?.homeAddress) {
            setAddress(user.homeAddress);
        }
    }, [cartItems, isAuthenticated, navigate, user]);

    const handleSelectItem = (itemId) => {
        const newSelected = new Set(selectedItems);
        if (newSelected.has(itemId)) {
            newSelected.delete(itemId);
        } else {
            newSelected.add(itemId);
        }
        setSelectedItems(newSelected);
    };

    const handleSelectAll = () => {
        if (selectedItems.size === cartItems.length) {
            setSelectedItems(new Set());
        } else {
            setSelectedItems(new Set(cartItems.map(item => item.id)));
        }
    };

    const handleQuantityChange = async (itemId, change) => {
        const currentQty = quantities[itemId] || 1;
        const newQty = Math.max(1, currentQty + change);
        
        // Get the item to check stock
        const item = cartItems.find(i => i.id === itemId);
        const maxStock = item?.album_id ? item.stock : item?.instrument_stock;
        
        if (newQty > maxStock) {
            showAlert(`Only ${maxStock} available in stock.`);
            return;
        }

        setQuantities(prev => ({ ...prev, [itemId]: newQty }));

        // Update quantity in backend
        try {
            await axios.put(`http://localhost:8800/cart/${itemId}`, {
                quantity: newQty,
                userId: user?.id
            }, {
                headers: { 'user-id': user?.id }
            });
            refreshCart();
        } catch (error) {
            console.error('Error updating quantity:', error);
            showAlert('Failed to update quantity');
            // Revert quantity on error
            setQuantities(prev => ({ ...prev, [itemId]: currentQty }));
        }
    };

    const handleDeleteSelected = async () => {
        if (selectedItems.size === 0) {
            showAlert('Please select items to delete');
            return;
        }

        showConfirmAlert(
            `Are you sure you want to delete ${selectedItems.size} item(s) from your cart?`,
            async () => {
                setLoading(true);
                try {
                    const deletePromises = Array.from(selectedItems).map(itemId =>
                        axios.delete(`http://localhost:8800/cart/${itemId}`, {
                            headers: { 'user-id': user?.id },
                            data: { userId: user?.id }
                        })
                    );
                    await Promise.all(deletePromises);
                    setSelectedItems(new Set());
                    refreshCart();
                    showAlert('Items deleted successfully!');
                } catch (error) {
                    console.error('Error deleting items:', error);
                    showAlert('Failed to delete items');
                } finally {
                    setLoading(false);
                }
            }
        );
    };

    const handleCheckout = () => {
        if (selectedItems.size === 0) {
            showAlert('Please select items to checkout');
            return;
        }

        const itemsToCheckout = cartItems.filter(item => selectedItems.has(item.id));
        setCheckoutItems(itemsToCheckout);
        setShowCheckout(true);
    };

    const handleMapClick = (e) => {
        const { lat, lng } = e.latlng;
        setMapCoordinates({ lat, lng });
        // Reverse geocode to get address (simplified - in production, use a geocoding service)
        setAddress(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    };

    const calculateTotal = () => {
        return cartItems
            .filter(item => selectedItems.has(item.id))
            .reduce((sum, item) => {
                const qty = quantities[item.id] || item.quantity;
                return sum + (parseFloat(item.price_at_time) * qty);
            }, 0);
    };

    const handlePlaceOrder = async () => {
        if (deliveryMode === 'delivery' && !address && !mapCoordinates) {
            showAlert('Please provide a delivery address or select a location on the map');
            return;
        }

        if (deliveryMode === 'delivery' && !address.trim()) {
            showAlert('Please provide a delivery address');
            return;
        }

        // Show confirmation dialog
        setShowConfirmDialog(true);
    };

    const confirmPlaceOrder = async () => {
        setShowConfirmDialog(false);
        setLoading(true);
        try {
            // Create order
            const orderData = {
                userId: user?.id,
                items: checkoutItems.map(item => ({
                    cartId: item.id,
                    albumId: item.album_id,
                    instrumentId: item.instrument_id,
                    quantity: quantities[item.id] || item.quantity,
                    price: parseFloat(item.price_at_time)
                })),
                deliveryMode,
                paymentMode,
                address: deliveryMode === 'delivery' ? address : pickupAddress,
                coordinates: deliveryMode === 'delivery' && mapCoordinates ? `${mapCoordinates.lat},${mapCoordinates.lng}` : null,
                totalAmount: calculateTotal()
            };

            await axios.post('http://localhost:8800/orders', orderData, {
                headers: { 'user-id': user?.id }
            });

            // Clear selected items and refresh cart
            setSelectedItems(new Set());
            setShowCheckout(false);
            refreshCart();
            showAlert('Order placed successfully!');
            navigate('/');
        } catch (error) {
            console.error('Error placing order:', error);
            showAlert(error.response?.data?.message || 'Failed to place order');
        } finally {
            setLoading(false);
        }
    };

    const getItemName = (item) => {
        return item.album_id ? item.prod_name : item.instrument_name;
    };

    const getItemImage = (item) => {
        if (item.album_id) {
            return `http://localhost:8800/albumCovers/${item.image}`;
        } else {
            return `http://localhost:8800/instrumentImages/${item.instrument_image}`;
        }
    };

    const getItemPrice = (item) => {
        return item.album_id ? item.price : item.instrument_price;
    };

    const getItemStock = (item) => {
        return item.album_id ? item.stock : item.instrument_stock;
    };

    if (!isAuthenticated()) {
        return null;
    }

    return (
        <div className="cart-page">
            <div className="cart-banner">
                <h1 className="cart-banner-title">Shopping Cart</h1>
            </div>
            
            <div className="cart-content-wrapper">
                <div className="cart-main-content">
                    {cartItems.length === 0 ? (
                        <div className="empty-cart">
                            <div className="cart-section">
                                <h2 className="section-title">Your Cart is Empty</h2>
                                <p className="empty-message">Add some items to get started!</p>
                                <button onClick={() => navigate('/shop')} className="shop-btn">
                                    Continue Shopping
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="cart-body">
                            <div className="cart-section">
                                <div className="cart-actions">
                                    <button
                                        className="select-all-btn"
                                        onClick={handleSelectAll}
                                    >
                                        {selectedItems.size === cartItems.length ? 'Deselect All' : 'Select All'}
                                    </button>
                                    {selectedItems.size > 0 && (
                                        <>
                                            <button
                                                className="checkout-btn"
                                                onClick={handleCheckout}
                                                disabled={loading}
                                            >
                                                Checkout ({selectedItems.size})
                                            </button>
                                            <button
                                                className="delete-btn"
                                                onClick={handleDeleteSelected}
                                                disabled={loading}
                                            >
                                                Delete Selected ({selectedItems.size})
                                            </button>
                                        </>
                                    )}
                                </div>

                                <div className="cart-items">
                                    {cartItems.map((item) => {
                                        const isSelected = selectedItems.has(item.id);
                                        const qty = quantities[item.id] || item.quantity;
                                        const stock = getItemStock(item);
                                        const isOutOfStock = stock <= 0;

                                        return (
                                            <div
                                                key={item.id}
                                                className={`cart-item ${isSelected ? 'selected' : ''} ${isOutOfStock ? 'out-of-stock' : ''}`}
                                            >
                                                <div className="cart-item-checkbox">
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        onChange={() => handleSelectItem(item.id)}
                                                        disabled={isOutOfStock}
                                                    />
                                                </div>
                                                <div className="cart-item-image">
                                                    <img src={getItemImage(item)} alt={getItemName(item)} />
                                                </div>
                                                <div className="cart-item-details">
                                                    <h3>{getItemName(item)}</h3>
                                                    <p className="cart-item-price">${parseFloat(item.price_at_time).toFixed(2)}</p>
                                                    {isOutOfStock && (
                                                        <p className="out-of-stock-text">Out of Stock</p>
                                                    )}
                                                </div>
                                                <div className="cart-item-quantity">
                                                    <button
                                                        className="qty-btn"
                                                        onClick={() => handleQuantityChange(item.id, -1)}
                                                        disabled={qty <= 1 || isOutOfStock}
                                                    >
                                                        −
                                                    </button>
                                                    <span className="qty-display">{qty}</span>
                                                    <button
                                                        className="qty-btn"
                                                        onClick={() => handleQuantityChange(item.id, 1)}
                                                        disabled={qty >= stock || isOutOfStock}
                                                    >
                                                        +
                                                    </button>
                                                </div>
                                                <div className="cart-item-total">
                                                    <p>${(parseFloat(item.price_at_time) * qty).toFixed(2)}</p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {selectedItems.size > 0 && (
                                    <div className="cart-summary">
                                        <div className="summary-row">
                                            <span>Subtotal ({selectedItems.size} items):</span>
                                            <span className="summary-total">${calculateTotal().toFixed(2)}</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Checkout Modal */}
            {showCheckout && (
                <div className="modal-overlay" onClick={() => setShowCheckout(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Checkout</h2>
                            <button 
                                className="modal-close"
                                onClick={() => setShowCheckout(false)}
                            >
                                ×
                            </button>
                        </div>
                        <div className="modal-body">

                        <div className="checkout-section">
                            <h3>Delivery Mode</h3>
                            <div className="radio-group">
                                <label>
                                    <input
                                        type="radio"
                                        value="pickup"
                                        checked={deliveryMode === 'pickup'}
                                        onChange={(e) => setDeliveryMode(e.target.value)}
                                    />
                                    In-store Pickup
                                </label>
                                <label>
                                    <input
                                        type="radio"
                                        value="delivery"
                                        checked={deliveryMode === 'delivery'}
                                        onChange={(e) => setDeliveryMode(e.target.value)}
                                    />
                                    Delivered to Your Home
                                </label>
                            </div>
                        </div>

                        {deliveryMode === 'pickup' && (
                            <div className="checkout-section">
                                <h3>Pickup Information</h3>
                                <div className="pickup-info">
                                    <p><strong>Address:</strong> {pickupAddress}</p>
                                    <p><strong>Contact:</strong> {pickupContact}</p>
                                    <p><strong>Hours:</strong> {pickupHours}</p>
                                    <p className="pickup-note">Please bring a valid ID when picking up your order.</p>
                                </div>
                            </div>
                        )}

                        {deliveryMode === 'delivery' && (
                            <div className="checkout-section">
                                <h3>Delivery Address</h3>
                                <div className="address-options">
                                    <label>
                                        <input
                                            type="radio"
                                            checked={!useMap}
                                            onChange={() => setUseMap(false)}
                                        />
                                        Type Address
                                    </label>
                                    <label>
                                        <input
                                            type="radio"
                                            checked={useMap}
                                            onChange={() => setUseMap(true)}
                                        />
                                        Choose on Map
                                    </label>
                                </div>

                                {useMap ? (
                                    <div className="map-container">
                                        <div className="map-placeholder">
                                            <p>Map will be displayed here</p>
                                            <p className="map-instructions">Click on the map to select your location</p>
                                            <p className="map-coordinates">
                                                {mapCoordinates
                                                    ? `Selected: ${mapCoordinates.lat.toFixed(6)}, ${mapCoordinates.lng.toFixed(6)}`
                                                    : 'No location selected'}
                                            </p>
                                            {/* In production, integrate with Leaflet or Google Maps */}
                                            <div className="map-interactive" onClick={(e) => {
                                                // Simulated map click - in production, use actual map library
                                                const rect = e.currentTarget.getBoundingClientRect();
                                                const lat = 14.5995 + (rect.height - e.clientY + rect.top) / rect.height * 0.1;
                                                const lng = 120.9842 + (e.clientX - rect.left) / rect.width * 0.1;
                                                handleMapClick({ latlng: { lat, lng } });
                                            }}>
                                                <div className="map-marker" style={{
                                                    left: mapCoordinates ? '50%' : '50%',
                                                    top: mapCoordinates ? '50%' : '50%'
                                                }}>📍</div>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <textarea
                                        className="address-input"
                                        placeholder="Enter your delivery address"
                                        value={address}
                                        onChange={(e) => setAddress(e.target.value)}
                                        rows="3"
                                    />
                                )}
                            </div>
                        )}

                        <div className="checkout-section">
                            <h3>Payment Mode</h3>
                            <div className="radio-group">
                                <label>
                                    <input
                                        type="radio"
                                        value="cod"
                                        checked={paymentMode === 'cod'}
                                        onChange={(e) => setPaymentMode(e.target.value)}
                                    />
                                    Cash on Delivery
                                </label>
                                <label>
                                    <input
                                        type="radio"
                                        value="online"
                                        checked={paymentMode === 'online'}
                                        onChange={(e) => setPaymentMode(e.target.value)}
                                    />
                                    Online Payment
                                </label>
                            </div>

                            {paymentMode === 'online' && (
                                <div className="qr-container">
                                    <p>Scan QR Code to Pay</p>
                                    <div className="qr-placeholder">
                                        <div className="qr-code">
                                            <div className="qr-pattern"></div>
                                            <div className="qr-pattern"></div>
                                            <div className="qr-pattern"></div>
                                            <div className="qr-pattern"></div>
                                        </div>
                                        <p className="qr-amount">${calculateTotal().toFixed(2)}</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="checkout-summary">
                            <div className="summary-row">
                                <span>Total:</span>
                                <span className="summary-total">${calculateTotal().toFixed(2)}</span>
                            </div>
                        </div>

                            <div className="modal-actions">
                                <button
                                    className="modal-btn secondary"
                                    onClick={() => setShowCheckout(false)}
                                >
                                    Cancel
                                </button>
                                <button
                                    className="modal-btn primary"
                                    onClick={handlePlaceOrder}
                                    disabled={loading}
                                >
                                    {loading ? 'Processing...' : 'Place Order'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Order Confirmation Dialog */}
            {showConfirmDialog && (
                <div className="modal-overlay" onClick={() => setShowConfirmDialog(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Confirm Order</h2>
                            <button 
                                className="modal-close"
                                onClick={() => setShowConfirmDialog(false)}
                            >
                                ×
                            </button>
                        </div>
                        <div className="modal-body">
                        <div className="confirm-details">
                            <p><strong>Items:</strong> {checkoutItems.length} item(s)</p>
                            <p><strong>Total:</strong> ${calculateTotal().toFixed(2)}</p>
                            <p><strong>Delivery Mode:</strong> {deliveryMode === 'pickup' ? 'In-store Pickup' : 'Home Delivery'}</p>
                            {deliveryMode === 'pickup' ? (
                                <div className="confirm-pickup">
                                    <p><strong>Pickup Address:</strong></p>
                                    <p>{pickupAddress}</p>
                                    <p><strong>Contact:</strong> {pickupContact}</p>
                                </div>
                            ) : (
                                <div className="confirm-delivery">
                                    <p><strong>Delivery Address:</strong></p>
                                    <p>{address}</p>
                                </div>
                            )}
                            <p><strong>Payment:</strong> {paymentMode === 'cod' ? 'Cash on Delivery' : 'Online Payment'}</p>
                        </div>
                            <div className="modal-actions">
                                <button
                                    className="modal-btn secondary"
                                    onClick={() => setShowConfirmDialog(false)}
                                    disabled={loading}
                                >
                                    Cancel
                                </button>
                                <button
                                    className="modal-btn primary"
                                    onClick={confirmPlaceOrder}
                                    disabled={loading}
                                >
                                    {loading ? 'Processing...' : 'Confirm Order'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Cart;

