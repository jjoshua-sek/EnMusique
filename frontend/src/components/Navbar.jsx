import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';
import vinyl from '../assets/images/pngimg.com - vinyl_PNG65.png';

const Navbar = () => {
    const { user, logout, isAuthenticated, isAdmin } = useAuth();

    const handleLogout = () => {
        logout();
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
                <Link to="/About" className="navbar-link">ABOUT US</Link>
                {!isAuthenticated() ? (
                    <>
                        <Link to="/signup" className="navbar-link navbar-signup-btn">SIGN UP</Link>
                        <Link to="/login" className="navbar-link navbar-login-btn">LOGIN</Link>
                    </>
                ) : (
                    <>
                        {isAdmin() && (
                            <span className="navbar-link navbar-admin-badge">ADMIN</span>
                        )}
                        <span className="navbar-link navbar-user-name">
                            {user?.username || user?.email}
                        </span>
                        <button onClick={handleLogout} className="navbar-link navbar-logout-btn">
                            LOGOUT
                        </button>
                    </>
                )}
                <button className="navbar-burger">
                    <span></span>
                    <span></span>
                    <span></span>
                </button>
            </div>
        </nav>
    );
};

export default Navbar;
