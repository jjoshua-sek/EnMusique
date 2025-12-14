import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import axios from 'axios';
import './Navbar.css';
import vinyl from '../assets/images/pngimg.com - vinyl_PNG65.png';

const Navbar = () => {
    const { user, logout, isAuthenticated, isAdmin } = useAuth();
    const { cartItems, cartCount } = useCart();
    const navigate = useNavigate();
    const [showCartPreview, setShowCartPreview] = useState(false);
    const [showManagementDropdown, setShowManagementDropdown] = useState(false);
    const [showProfileDropdown, setShowProfileDropdown] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchSuggestions, setSearchSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const managementDropdownTimeoutRef = useRef(null);
    const profileDropdownRef = useRef(null);
    const searchTimeoutRef = useRef(null);
    const searchRef = useRef(null);

    // Cleanup timeout on unmount
    useEffect(() => {
        return () => {
            if (managementDropdownTimeoutRef.current) {
                clearTimeout(managementDropdownTimeoutRef.current);
            }
        };
    }, []);

    // Close profile dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
                setShowProfileDropdown(false);
            }
            if (searchRef.current && !searchRef.current.contains(event.target)) {
                setShowSuggestions(false);
            }
        };

        if (showProfileDropdown || showSuggestions) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showProfileDropdown, showSuggestions]);

    // Search functionality
    useEffect(() => {
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        if (searchQuery.trim().length > 0) {
            searchTimeoutRef.current = setTimeout(async () => {
                try {
                    const res = await axios.get(`http://localhost:8800/search?q=${encodeURIComponent(searchQuery)}`);
                    const allSuggestions = [
                        ...res.data.albums.map(item => ({ ...item, type: 'album' })),
                        ...res.data.instruments.map(item => ({ ...item, type: 'instrument' }))
                    ];
                    setSearchSuggestions(allSuggestions);
                    setShowSuggestions(true);
                } catch (err) {
                    console.error('Error fetching search suggestions:', err);
                    setSearchSuggestions([]);
                }
            }, 300); // Debounce search
        } else {
            setSearchSuggestions([]);
            setShowSuggestions(false);
        }

        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }
        };
    }, [searchQuery]);

    const handleSearchInputChange = (e) => {
        const value = e.target.value;
        // Only allow letters, numbers, comma, and hyphen
        const allowedPattern = /^[a-zA-Z0-9,\- ]*$/;
        if (allowedPattern.test(value)) {
            setSearchQuery(value);
        }
    };

    const handleSearchSubmit = async (e) => {
        e.preventDefault();
        if (searchQuery.trim().length > 0) {
            setShowSuggestions(false);
            // Check if search has results before navigating
            try {
                const res = await axios.get(`http://localhost:8800/search?q=${encodeURIComponent(searchQuery.trim())}`);
                const hasResults = (res.data.albums && res.data.albums.length > 0) || 
                                  (res.data.instruments && res.data.instruments.length > 0);
                
                // Navigate to shop page regardless
                navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}${!hasResults ? '&noresults=true' : ''}`);
                setSearchQuery('');
            } catch (err) {
                // On error, still navigate but mark as no results
                navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}&noresults=true`);
                setSearchQuery('');
            }
        }
    };

    const handleSuggestionClick = (item) => {
        setShowSuggestions(false);
        setSearchQuery('');
        // Pass the item type and id to help the shop page navigate correctly
        if (item.type === 'instrument') {
            navigate(`/shop?search=${encodeURIComponent(item.name)}&type=instrument&id=${item.id}`);
        } else {
            navigate(`/shop?search=${encodeURIComponent(item.name)}&type=album`);
        }
    };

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
            <div className="navbar-center" ref={searchRef}>
                <form onSubmit={handleSearchSubmit} className="search-form">
                    <input 
                        type="text" 
                        placeholder="Search..." 
                        className="search-input"
                        value={searchQuery}
                        onChange={handleSearchInputChange}
                        onFocus={() => {
                            if (searchSuggestions.length > 0) {
                                setShowSuggestions(true);
                            }
                        }}
                    />
                    {showSuggestions && searchSuggestions.length > 0 && (
                        <div className="search-suggestions">
                            {searchSuggestions.map((item, index) => (
                                <div
                                    key={`${item.type}-${item.id}`}
                                    className="search-suggestion-item"
                                    onClick={() => handleSuggestionClick(item)}
                                >
                                    <div className="suggestion-image">
                                        <img 
                                            src={item.type === 'album' 
                                                ? `http://localhost:8800/albumCovers/${item.image}`
                                                : `http://localhost:8800/instrumentImages/${item.image}`
                                            }
                                            alt={item.name}
                                        />
                                    </div>
                                    <div className="suggestion-details">
                                        <p className="suggestion-name">{item.name}</p>
                                        <p className="suggestion-type">{item.type === 'album' ? 'Album' : item.type === 'instrument' ? 'Instrument' : item.type}</p>
                                        <p className="suggestion-price">${parseFloat(item.price).toFixed(2)}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </form>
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
                                        {cartItems.slice(0, 5).map((item) => {
                                            // Determine if item is an album or instrument
                                            const isAlbum = item.album_id !== null && item.album_id !== undefined;
                                            const itemImage = isAlbum 
                                                ? `http://localhost:8800/albumCovers/${item.image}` 
                                                : `http://localhost:8800/instrumentImages/${item.instrument_image}`;
                                            const itemName = isAlbum ? item.prod_name : item.instrument_name;
                                            
                                            return (
                                                <div key={item.id} className="cart-preview-item">
                                                    <img 
                                                        src={itemImage}
                                                        alt={itemName}
                                                        className="cart-preview-item-image"
                                                    />
                                                    <div className="cart-preview-item-details">
                                                        <p className="cart-preview-item-name">{itemName}</p>
                                                        <p className="cart-preview-item-quantity">Qty: {item.quantity}</p>
                                                        <p className="cart-preview-item-price">${(parseFloat(item.price_at_time) * item.quantity).toFixed(2)}</p>
                                                    </div>
                                                </div>
                                            );
                                        })}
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
                        <div
                            className="profile-dropdown-container"
                            ref={profileDropdownRef}
                        >
                            <button 
                                className={`navbar-link navbar-user-name ${isAdmin() ? 'navbar-user-name-admin' : ''}`}
                                onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                            >
                                {user?.username || user?.email}
                            </button>
                            {showProfileDropdown && (
                                <div className="profile-dropdown">
                                    <Link
                                        to="/profile"
                                        className="profile-dropdown-item"
                                        onClick={() => setShowProfileDropdown(false)}
                                    >
                                        Profile
                                    </Link>
                                    <Link
                                        to="/orders"
                                        className="profile-dropdown-item"
                                        onClick={() => setShowProfileDropdown(false)}
                                    >
                                        Orders
                                    </Link>
                                </div>
                            )}
                        </div>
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
