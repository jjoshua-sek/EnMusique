import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useAlert } from '../context/AlertContext';
import './Profile.css';

const Profile = () => {
    const { user, isAuthenticated, logout, refreshUser } = useAuth();
    const { showAlert } = useAlert();
    const navigate = useNavigate();
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false);
    const [show2FASetup, setShow2FASetup] = useState(false);
    const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
    const [editingField, setEditingField] = useState(null);
    const [editValues, setEditValues] = useState({
        username: '',
        homeAddress: '',
        password: '',
        confirmPassword: ''
    });
    const [updating, setUpdating] = useState(false);

    if (!isAuthenticated()) {
        navigate('/login');
        return null;
    }

    // Get user's join date (created_at from user object or use current date as fallback)
    const joinDate = user?.created_at 
        ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
        : new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

    const handleSetup2FA = async () => {
        try {
            // TODO: Implement 2FA setup logic
            showAlert('2FA setup feature coming soon!');
            setShow2FASetup(false);
        } catch (error) {
            showAlert('Failed to set up 2FA. Please try again.');
        }
    };

    const handleDeactivateAccount = async () => {
        try {
            const response = await fetch(`http://localhost:8800/users/${user.id}/deactivate`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'user-id': user.id.toString()
                }
            });

            const data = await response.json();

            if (response.ok) {
                showAlert('Account deactivated successfully. You will be logged out.');
                setTimeout(() => {
                    logout();
                    navigate('/login');
                }, 2000);
            } else {
                showAlert(data.message || 'Failed to deactivate account');
            }
        } catch (error) {
            console.error('Error deactivating account:', error);
            showAlert('Failed to deactivate account. Please try again.');
        } finally {
            setShowDeactivateConfirm(false);
        }
    };

    const handleDeleteAccount = async () => {
        try {
            const response = await fetch(`http://localhost:8800/users/${user.id}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'user-id': user.id
                }
            });

            const data = await response.json();

            if (response.ok) {
                showAlert('Account deleted successfully. You will be logged out.');
                setTimeout(() => {
                    logout();
                    navigate('/login');
                }, 2000);
            } else {
                showAlert(data.message || 'Failed to delete account');
            }
        } catch (error) {
            showAlert('Failed to delete account. Please try again.');
        } finally {
            setShowDeleteConfirm(false);
        }
    };

    const handleStartEdit = (field) => {
        setEditingField(field);
        setEditValues({
            username: field === 'username' ? (user?.username || '') : '',
            homeAddress: field === 'homeAddress' ? (user?.homeAddress || '') : '',
            password: '',
            confirmPassword: ''
        });
    };

    const handleCancelEdit = () => {
        setEditingField(null);
        setEditValues({
            username: '',
            homeAddress: '',
            password: '',
            confirmPassword: ''
        });
    };

    const handleUpdateField = async (field) => {
        if (field === 'password') {
            if (!editValues.password || editValues.password.length < 6) {
                showAlert('Password must be at least 6 characters long');
                return;
            }
            if (editValues.password !== editValues.confirmPassword) {
                showAlert('Passwords do not match');
                return;
            }
        }

        if (field === 'username' && !editValues.username.trim()) {
            showAlert('Username cannot be empty');
            return;
        }

        setUpdating(true);
        try {
            const updateData = {};
            if (field === 'username') {
                updateData.username = editValues.username.trim();
            } else if (field === 'homeAddress') {
                updateData.homeAddress = editValues.homeAddress.trim();
            } else if (field === 'password') {
                updateData.password = editValues.password;
            }

            const response = await fetch(`http://localhost:8800/users/${user.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'user-id': user.id.toString()
                },
                body: JSON.stringify(updateData)
            });

            const data = await response.json();

            if (response.ok) {
                showAlert(`${field === 'username' ? 'Username' : field === 'homeAddress' ? 'Home address' : 'Password'} updated successfully!`);
                setEditingField(null);
                setEditValues({
                    username: '',
                    homeAddress: '',
                    password: '',
                    confirmPassword: ''
                });
                // Refresh user data
                if (refreshUser) {
                    refreshUser();
                } else {
                    // Reload page to get updated user data
                    window.location.reload();
                }
            } else {
                showAlert(data.message || `Failed to update ${field}`);
            }
        } catch (error) {
            console.error(`Error updating ${field}:`, error);
            showAlert(`Failed to update ${field}. Please try again.`);
        } finally {
            setUpdating(false);
        }
    };


    return (
        <div className="profile-page">
            <div className="profile-banner">
                {/* Banner image - you can add a custom banner later */}
            </div>
            
            <div className="profile-content-wrapper">
                <div className="profile-avatar-container">
                    <div className="profile-greeting">
                        Hello, {user?.username || 'User'}!
                    </div>
                </div>

                <div className="profile-main-content">
                    <div className="profile-header">
                        <div className="profile-username-section">
                            <h1 className="profile-username">{user?.username || 'User'}</h1>
                            <div className="profile-badge">
                                {user?.role === 'admin' ? 'ADMIN' : 'USER'}
                            </div>
                        </div>
                        <div className="profile-meta">
                            <div className="profile-meta-item">
                                <span className="meta-label">Member Since</span>
                                <span className="meta-value">{joinDate}</span>
                            </div>
                        </div>
                    </div>

                    <div className="profile-body">
                        <div className="profile-section">
                            <h2 className="section-title">About Me</h2>
                            <div className="profile-info-grid">
                                <div className="info-item">
                                    <span className="info-label">Email</span>
                                    <span className="info-value">{user?.email || 'N/A'}</span>
                                </div>
                                <div className="info-item">
                                    <span className="info-label">Username</span>
                                    {editingField === 'username' ? (
                                        <div className="edit-field-container">
                                            <input
                                                type="text"
                                                className="edit-input"
                                                value={editValues.username}
                                                onChange={(e) => setEditValues({...editValues, username: e.target.value})}
                                                placeholder="Enter new username"
                                            />
                                            <div className="edit-actions">
                                                <button
                                                    className="edit-btn save"
                                                    onClick={() => handleUpdateField('username')}
                                                    disabled={updating}
                                                >
                                                    {updating ? 'Saving...' : 'Save'}
                                                </button>
                                                <button
                                                    className="edit-btn cancel"
                                                    onClick={handleCancelEdit}
                                                    disabled={updating}
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="info-value-with-action">
                                            <span className="info-value">{user?.username || 'N/A'}</span>
                                            <button
                                                className="edit-field-btn"
                                                onClick={() => handleStartEdit('username')}
                                            >
                                                Edit
                                            </button>
                                        </div>
                                    )}
                                </div>
                                {user?.contactNumber && (
                                    <div className="info-item">
                                        <span className="info-label">Contact Number</span>
                                        <span className="info-value">{user.contactNumber}</span>
                                    </div>
                                )}
                                <div className="info-item">
                                    <span className="info-label">Home Address</span>
                                    {editingField === 'homeAddress' ? (
                                        <div className="edit-field-container">
                                            <textarea
                                                className="edit-input"
                                                value={editValues.homeAddress}
                                                onChange={(e) => setEditValues({...editValues, homeAddress: e.target.value})}
                                                placeholder="Enter your home address"
                                                rows="3"
                                            />
                                            <div className="edit-actions">
                                                <button
                                                    className="edit-btn save"
                                                    onClick={() => handleUpdateField('homeAddress')}
                                                    disabled={updating}
                                                >
                                                    {updating ? 'Saving...' : 'Save'}
                                                </button>
                                                <button
                                                    className="edit-btn cancel"
                                                    onClick={handleCancelEdit}
                                                    disabled={updating}
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="info-value-with-action">
                                            <span className="info-value">{user?.homeAddress || 'Not set'}</span>
                                            <button
                                                className="edit-field-btn"
                                                onClick={() => handleStartEdit('homeAddress')}
                                            >
                                                {user?.homeAddress ? 'Edit' : 'Add'}
                                            </button>
                                        </div>
                                    )}
                                </div>
                                <div className="info-item">
                                    <span className="info-label">Password</span>
                                    {editingField === 'password' ? (
                                        <div className="edit-field-container">
                                            <input
                                                type="password"
                                                className="edit-input"
                                                value={editValues.password}
                                                onChange={(e) => setEditValues({...editValues, password: e.target.value})}
                                                placeholder="Enter new password"
                                            />
                                            <input
                                                type="password"
                                                className="edit-input"
                                                value={editValues.confirmPassword}
                                                onChange={(e) => setEditValues({...editValues, confirmPassword: e.target.value})}
                                                placeholder="Confirm new password"
                                            />
                                            <div className="edit-actions">
                                                <button
                                                    className="edit-btn save"
                                                    onClick={() => handleUpdateField('password')}
                                                    disabled={updating}
                                                >
                                                    {updating ? 'Saving...' : 'Save'}
                                                </button>
                                                <button
                                                    className="edit-btn cancel"
                                                    onClick={handleCancelEdit}
                                                    disabled={updating}
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="info-value-with-action">
                                            <span className="info-value">••••••••</span>
                                            <button
                                                className="edit-field-btn"
                                                onClick={() => handleStartEdit('password')}
                                            >
                                                Change Password
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="profile-section">
                            <h2 className="section-title">Account Settings</h2>
                            <div className="settings-list">
                                <div className="setting-item">
                                    <div className="setting-info">
                                        <h3 className="setting-title">Two-Factor Authentication</h3>
                                        <p className="setting-description">
                                            Add an extra layer of security to your account
                                        </p>
                                    </div>
                                    <div className="setting-action">
                                        {twoFactorEnabled ? (
                                            <span className="setting-status enabled">Enabled</span>
                                        ) : (
                                            <button 
                                                className="setting-btn primary"
                                                onClick={() => setShow2FASetup(true)}
                                            >
                                                Set Up
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div className="setting-item">
                                    <div className="setting-info">
                                        <h3 className="setting-title">Deactivate Account</h3>
                                        <p className="setting-description">
                                            Temporarily disable your account. You can reactivate it later.
                                        </p>
                                    </div>
                                    <div className="setting-action">
                                        <button 
                                            className="setting-btn danger"
                                            onClick={() => setShowDeactivateConfirm(true)}
                                        >
                                            Deactivate
                                        </button>
                                    </div>
                                </div>

                                <div className="setting-item">
                                    <div className="setting-info">
                                        <h3 className="setting-title">Delete Account</h3>
                                        <p className="setting-description">
                                            Permanently delete your account and all associated data. This action cannot be undone.
                                        </p>
                                    </div>
                                    <div className="setting-action">
                                        <button 
                                            className="setting-btn danger"
                                            onClick={() => setShowDeleteConfirm(true)}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* 2FA Setup Modal */}
            {show2FASetup && (
                <div className="modal-overlay" onClick={() => setShow2FASetup(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Set Up Two-Factor Authentication</h2>
                            <button 
                                className="modal-close"
                                onClick={() => setShow2FASetup(false)}
                            >
                                ×
                            </button>
                        </div>
                        <div className="modal-body">
                            <p>2FA setup feature will be available soon. This will help secure your account with an additional authentication step.</p>
                            <div className="modal-actions">
                                <button 
                                    className="modal-btn secondary"
                                    onClick={() => setShow2FASetup(false)}
                                >
                                    Cancel
                                </button>
                                <button 
                                    className="modal-btn primary"
                                    onClick={handleSetup2FA}
                                >
                                    Continue
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Deactivate Account Confirmation */}
            {showDeactivateConfirm && (
                <div className="modal-overlay" onClick={() => setShowDeactivateConfirm(false)}>
                    <div className="modal-content danger" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Deactivate Account</h2>
                            <button 
                                className="modal-close"
                                onClick={() => setShowDeactivateConfirm(false)}
                            >
                                ×
                            </button>
                        </div>
                        <div className="modal-body">
                            <p>Are you sure you want to deactivate your account? Your account will be temporarily disabled, but you can reactivate it later by logging in.</p>
                            <div className="modal-actions">
                                <button 
                                    className="modal-btn secondary"
                                    onClick={() => setShowDeactivateConfirm(false)}
                                >
                                    Cancel
                                </button>
                                <button 
                                    className="modal-btn danger"
                                    onClick={handleDeactivateAccount}
                                >
                                    Deactivate Account
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Account Confirmation */}
            {showDeleteConfirm && (
                <div className="modal-overlay" onClick={() => setShowDeleteConfirm(false)}>
                    <div className="modal-content danger" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Delete Account</h2>
                            <button 
                                className="modal-close"
                                onClick={() => setShowDeleteConfirm(false)}
                            >
                                ×
                            </button>
                        </div>
                        <div className="modal-body">
                            <p className="warning-text">
                                <strong>Warning:</strong> This action cannot be undone. This will permanently delete your account and all associated data including orders, cart items, and personal information.
                            </p>
                            <p>Are you absolutely sure you want to delete your account?</p>
                            <div className="modal-actions">
                                <button 
                                    className="modal-btn secondary"
                                    onClick={() => setShowDeleteConfirm(false)}
                                >
                                    Cancel
                                </button>
                                <button 
                                    className="modal-btn danger"
                                    onClick={handleDeleteAccount}
                                >
                                    Delete Account Permanently
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Profile;
