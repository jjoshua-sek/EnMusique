import React from 'react';
import { Link } from 'react-router-dom';
import './Navbar.css';
import vinyl from '../assets/images/pngimg.com - vinyl_PNG65.png';

const Navbar = () => {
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
                <Link to="/signup" className="navbar-link navbar-signup-btn">SIGN UP</Link>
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
