import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import './Navbar.css';
import vinyl from '../assets/images/pngimg.com - vinyl_PNG65.png';

const Navbar = () => {
    const { user, logout, isAuthenticated, isAdmin } = useAuth();
    const { cartItems, cartCount } = useCart();
    const [showCartPreview, setShowCartPreview] = useState(false);
    const [showManagementDropdown, setShowManagementDropdown] = useState(false);
    const managementDropdownTimeoutRef = useRef(null);

    // Cleanup timeout on unmount
    useEffect(() => {
        return () => {
            if (managementDropdownTimeoutRef.current) {
                clearTimeout(managementDropdownTimeoutRef.current);
            }
        };
    }, []);

    const handleLogout = () => {
        logout();
    };

    const handleCartMouseEnter = () => {
        setShowCartPreview(true);
    };

    const handleCartMouseLeave = () => {
        setShowCartPreview(false);
    };

    return (
        <nav className="navbar">
            <Link to="/" className="navbar-left">
                <img src={vinyl} alt="logo" className="navbar-logo" />
                <span className="navbar-title">EN MUSIQUE</span>
            </Link>
            <div className="navbar-center">
                <input type="text" placeholder="Search..." className="search-input" />
            </div>
            <div className="navbar-right">
                <Link to="/shop" className="navbar-link">BROWSE</Link>
                {!isAdmin() && (
                    <Link to="/About" className="navbar-link">ABOUT US</Link>
                )}
                <div 
                    className="navbar-cart-container"
                    onMouseEnter={handleCartMouseEnter}
                    onMouseLeave={handleCartMouseLeave}
                >
                    <Link to="/cart" className="navbar-cart">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M7 18C5.9 18 5.01 18.9 5.01 20C5.01 21.1 5.9 22 7 22C8.1 22 9 21.1 9 20C9 18.9 8.1 18 7 18ZM1 2V4H3L6.6 11.59L5.25 14.04C5.09 14.32 5 14.65 5 15C5 16.1 5.9 17 7 17H19V15H7.42C7.28 15 7.17 14.89 7.17 14.75L7.2 14.63L8.1 13H16.55C17.3 13 17.96 12.59 18.3 11.97L21.88 5.48C22.25 4.82 21.77 4 21.01 4H5.21L4.27 2H1ZM17 18C15.9 18 15.01 18.9 15.01 20C15.01 21.1 15.9 22 17 22C18.1 22 19 21.1 19 20C19 18.9 18.1 18 17 18Z" fill="currentColor"/>
                        </svg>
                        {cartCount > 0 && (
                            <span className="cart-badge">{cartCount}</span>
                        )}
                    </Link>
                    {showCartPreview && (
                        <div className="cart-preview">
                            <div className="cart-preview-header">
                                <h3>Shopping Cart</h3>
                                {cartCount > 0 && <span className="cart-preview-count">{cartCount} item{cartCount !== 1 ? 's' : ''}</span>}
                            </div>
                            <div className="cart-preview-items">
                                {!isAuthenticated() || cartItems.length === 0 ? (
                                    <div className="cart-preview-empty">
                                        <p>Your cart is empty</p>
                                    </div>
                                ) : (
                                    <>
                                        {cartItems.slice(0, 5).map((item) => (
                                            <div key={item.id} className="cart-preview-item">
                                                <img 
                                                    src={`http://localhost:8800/albumCovers/${item.image}`} 
                                                    alt={item.prod_name}
                                                    className="cart-preview-item-image"
                                                />
                                                <div className="cart-preview-item-details">
                                                    <p className="cart-preview-item-name">{item.prod_name}</p>
                                                    <p className="cart-preview-item-quantity">Qty: {item.quantity}</p>
                                                    <p className="cart-preview-item-price">${(item.price_at_time * item.quantity).toFixed(2)}</p>
                                                </div>
                                            </div>
                                        ))}
                                        {cartItems.length > 5 && (
                                            <div className="cart-preview-more">
                                                <p>+{cartItems.length - 5} more item{cartItems.length - 5 !== 1 ? 's' : ''}</p>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                            {isAuthenticated() && cartItems.length > 0 && (
                                <Link to="/cart" className="cart-preview-button">
                                    View Cart
                                </Link>
                            )}
                        </div>
                    )}
                </div>
                {!isAuthenticated() ? (
                    <>
                        <Link to="/signup" className="navbar-link navbar-signup-btn">SIGN UP</Link>
                        <Link to="/login" className="navbar-link navbar-login-btn">LOGIN</Link>
                    </>
                ) : (
                    <>
                        {isAdmin() && (
                            <div 
                                className="management-dropdown-container"
                                onMouseEnter={() => {
                                    if (managementDropdownTimeoutRef.current) {
                                        clearTimeout(managementDropdownTimeoutRef.current);
                                        managementDropdownTimeoutRef.current = null;
                                    }
                                    setShowManagementDropdown(true);
                                }}
                                onMouseLeave={() => {
                                    managementDropdownTimeoutRef.current = setTimeout(() => {
                                        setShowManagementDropdown(false);
                                    }, 300); // 300ms delay before closing
                                }}
                            >
                                <button className="navbar-link navbar-admin-link management-dropdown-btn">
                                    MANAGEMENT
                                </button>
                                {showManagementDropdown && (
                                    <div 
                                        className="management-dropdown"
                                        onMouseEnter={() => {
                                            if (managementDropdownTimeoutRef.current) {
                                                clearTimeout(managementDropdownTimeoutRef.current);
                                                managementDropdownTimeoutRef.current = null;
                                            }
                                        }}
                                        onMouseLeave={() => {
                                            managementDropdownTimeoutRef.current = setTimeout(() => {
                                                setShowManagementDropdown(false);
                                            }, 300);
                                        }}
                                    >
                                        <Link 
                                            to="/users" 
                                            className="management-dropdown-item"
                                            onClick={() => setShowManagementDropdown(false)}
                                        >
                                            MANAGE USERS
                                        </Link>
                                        <Link 
                                            to="/Add" 
                                            className="management-dropdown-item"
                                            onClick={() => setShowManagementDropdown(false)}
                                        >
                                            ADD PRODUCTS
                                        </Link>
                                        <Link 
                                            to="/manage-products" 
                                            className="management-dropdown-item"
                                            onClick={() => setShowManagementDropdown(false)}
                                        >
                                            MANAGE PRODUCTS
                                        </Link>
                                        <Link 
                                            to="/audit-log" 
                                            className="management-dropdown-item"
                                            onClick={() => setShowManagementDropdown(false)}
                                        >
                                            AUDIT LOG
                                        </Link>
                                    </div>
                                )}
                            </div>
                        )}
                        <Link 
                            to="/profile"
                            className={`navbar-link navbar-user-name ${isAdmin() ? 'navbar-user-name-admin' : ''}`}
                        >
                            {user?.username || user?.email}
                        </Link>
                        <button onClick={handleLogout} className="navbar-link navbar-logout-btn">
                            LOGOUT
                        </button>
                    </>
                )}
            </div>
        </nav>
    );
};

export default Navbar;
