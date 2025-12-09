import React from 'react';
import './Navbar.css';
import vinyl from '../assets/images/pngimg.com - vinyl_PNG65.png';

const Navbar = () => {
    return (
        <nav className="navbar">
            <div className="navbar-left">
                <img src={vinyl} alt="logo" className="navbar-logo" />
                <span className="navbar-title">En Musique</span>
            </div>
            <div className="navbar-center">
                <input type="text" placeholder="Search..." className="search-input" />
            </div>
            <div className="navbar-right">
                <a href="#" className="navbar-link">Album</a>
                <a href="#" className="navbar-link">Chart</a>
                <a href="#" className="navbar-link">Video</a>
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
