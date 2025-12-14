import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import './Profile.css';

const Profile = () => {
    const { user, isAuthenticated } = useAuth();
    const navigate = useNavigate();

    if (!isAuthenticated()) {
        navigate('/login');
        return null;
    }

    return (
        <div className="profile-page">
            <div className="profile-container">
                <h1 className="profile-title">User Profile</h1>
                
                <div className="profile-content">
                    <div className="profile-section">
                        <h2>Account Information</h2>
                        <div className="profile-info">
                            <div className="info-row">
                                <span className="info-label">Username:</span>
                                <span className="info-value">{user?.username || 'N/A'}</span>
                            </div>
                            <div className="info-row">
                                <span className="info-label">Email:</span>
                                <span className="info-value">{user?.email || 'N/A'}</span>
                            </div>
                            <div className="info-row">
                                <span className="info-label">Role:</span>
                                <span className="info-value">{user?.role || 'user'}</span>
                            </div>
                            {user?.contactNumber && (
                                <div className="info-row">
                                    <span className="info-label">Contact Number:</span>
                                    <span className="info-value">{user.contactNumber}</span>
                                </div>
                            )}
                            {user?.homeAddress && (
                                <div className="info-row">
                                    <span className="info-label">Home Address:</span>
                                    <span className="info-value">{user.homeAddress}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="profile-section">
                        <h2>Order History</h2>
                        <p className="placeholder-text">Order history will be displayed here.</p>
                    </div>

                    <div className="profile-section">
                        <h2>Settings</h2>
                        <p className="placeholder-text">Profile settings will be available here.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Profile;

