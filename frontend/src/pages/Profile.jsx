import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useAlert } from '../context/AlertContext';
import './Profile.css';

const Profile = () => {
    const { user, isAuthenticated, logout, refreshUser, login } = useAuth();
    const { showAlert, showConfirmAlert } = useAlert();
    const navigate = useNavigate();
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false);
    const [show2FASetup, setShow2FASetup] = useState(false);
    const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
    const [qrCode, setQrCode] = useState(null);
    const [twoFactorSecret, setTwoFactorSecret] = useState(null);
    const [verificationCode, setVerificationCode] = useState('');
    const [verifying, setVerifying] = useState(false);
    const [generatingQR, setGeneratingQR] = useState(false);
    const [editingField, setEditingField] = useState(null);
    const [editValues, setEditValues] = useState({
        username: '',
        homeAddress: '',
        currentPassword: '',
        password: '',
        confirmPassword: ''
    });
    const [updating, setUpdating] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    // Check 2FA status on component mount
    useEffect(() => {
        const check2FAStatus = async () => {
            if (user?.id) {
                try {
                    const response = await fetch(`http://localhost:8800/users/${user.id}/2fa/status`, {
                        headers: {
                            'user-id': user.id.toString()
                        }
                    });
                    if (response.ok) {
                        const data = await response.json();
                        setTwoFactorEnabled(data.enabled);
                    }
                } catch (error) {
                    console.error('Error checking 2FA status:', error);
                }
            }
        };
        check2FAStatus();
    }, [user?.id]);

    if (!isAuthenticated()) {
        navigate('/login');
        return null;
    }

    // Get user's join date (created_at from user object or use current date as fallback)
    const joinDate = user?.created_at 
        ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
        : new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

    const handleSetup2FA = async () => {
        setGeneratingQR(true);
        try {
            const response = await fetch(`http://localhost:8800/users/${user.id}/2fa/generate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'user-id': user.id.toString()
                }
            });

            const data = await response.json();

            if (response.ok) {
                setQrCode(data.qrCode);
                setTwoFactorSecret(data.secret);
                setShow2FASetup(true);
            } else {
                showAlert(data.message || 'Failed to generate QR code');
            }
        } catch (error) {
            console.error('Error generating 2FA:', error);
            showAlert('Failed to set up 2FA. Please try again.');
        } finally {
            setGeneratingQR(false);
        }
    };

    const handleVerify2FA = async () => {
        if (!verificationCode || verificationCode.length !== 6) {
            showAlert('Please enter a valid 6-digit code');
            return;
        }

        setVerifying(true);
        try {
            const response = await fetch(`http://localhost:8800/users/${user.id}/2fa/verify`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'user-id': user.id.toString()
                },
                body: JSON.stringify({
                    token: verificationCode,
                    secret: twoFactorSecret
                })
            });

            const data = await response.json();

            if (response.ok) {
                showAlert('2FA enabled successfully!');
                setTwoFactorEnabled(true);
                setShow2FASetup(false);
                setQrCode(null);
                setTwoFactorSecret(null);
                setVerificationCode('');
                if (refreshUser) {
                    await refreshUser();
                }
            } else {
                showAlert(data.message || 'Invalid verification code. Please try again.');
            }
        } catch (error) {
            console.error('Error verifying 2FA:', error);
            showAlert('Failed to verify code. Please try again.');
        } finally {
            setVerifying(false);
        }
    };

    const handleDisable2FA = async () => {
        showConfirmAlert(
            'Are you sure you want to disable 2FA? This will make your account less secure.',
            async () => {
                try {
                    const response = await fetch(`http://localhost:8800/users/${user.id}/2fa/disable`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'user-id': user.id.toString()
                        }
                    });

                    const data = await response.json();

                    if (response.ok) {
                        showAlert('2FA disabled successfully');
                        setTwoFactorEnabled(false);
                        if (refreshUser) {
                            await refreshUser();
                        }
                    } else {
                        showAlert(data.message || 'Failed to disable 2FA');
                    }
                } catch (error) {
                    console.error('Error disabling 2FA:', error);
                    showAlert('Failed to disable 2FA. Please try again.');
                }
            }
        );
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
            currentPassword: '',
            password: '',
            confirmPassword: ''
        });
    };

    const handleCancelEdit = () => {
        setEditingField(null);
        setEditValues({
            username: '',
            homeAddress: '',
            currentPassword: '',
            password: '',
            confirmPassword: ''
        });
    };

    const handleUpdateField = async (field) => {
        if (field === 'password') {
            if (!editValues.currentPassword) {
                showAlert('Please enter your current password');
                return;
            }
            if (!editValues.password || editValues.password.length < 6) {
                showAlert('Password must be at least 6 characters long');
                return;
            }
            if (editValues.password !== editValues.confirmPassword) {
                showAlert('Passwords do not match');
                return;
            }
        }

        if (field === 'username') {
            if (!editValues.username.trim()) {
                showAlert('Username cannot be empty');
                return;
            }
            if (editValues.username.trim().length > 12) {
                showAlert('Username must be 12 characters or less');
                return;
            }
        }

        setUpdating(true);
        try {
            const updateData = {};
            if (field === 'username') {
                updateData.username = editValues.username.trim();
            } else if (field === 'homeAddress') {
                updateData.homeAddress = editValues.homeAddress.trim();
            } else if (field === 'password') {
                updateData.currentPassword = editValues.currentPassword;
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

            if (response.ok && data && data.id) {
                showAlert(`${field === 'username' ? 'Username' : field === 'homeAddress' ? 'Home address' : 'Password'} updated successfully!`);
                setEditingField(null);
                setEditValues({
                    username: '',
                    homeAddress: '',
                    currentPassword: '',
                    password: '',
                    confirmPassword: ''
                });
                // Update user data directly in context and localStorage
                if (login) {
                    login(data); // This updates the context immediately
                } else if (refreshUser) {
                    await refreshUser();
                } else {
                    localStorage.setItem('user', JSON.stringify(data));
                }
                // Force re-render
                setRefreshKey(prev => prev + 1);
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
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    if (value.length <= 12) {
                                                        setEditValues({...editValues, username: value});
                                                    }
                                                }}
                                                placeholder="Enter new username (max 12 characters)"
                                                maxLength={12}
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
                                                value={editValues.currentPassword}
                                                onChange={(e) => setEditValues({...editValues, currentPassword: e.target.value})}
                                                placeholder="Enter current password"
                                            />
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
                                            <>
                                                <span className="setting-status enabled">Enabled</span>
                                                <button 
                                                    className="setting-btn danger"
                                                    onClick={handleDisable2FA}
                                                    style={{ marginLeft: '10px' }}
                                                >
                                                    Disable
                                                </button>
                                            </>
                                        ) : (
                                            <button 
                                                className="setting-btn primary"
                                                onClick={handleSetup2FA}
                                                disabled={generatingQR}
                                            >
                                                {generatingQR ? 'Generating...' : 'Set Up'}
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
                <div className="modal-overlay" onClick={() => {
                    setShow2FASetup(false);
                    setQrCode(null);
                    setTwoFactorSecret(null);
                    setVerificationCode('');
                }}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Set Up Two-Factor Authentication</h2>
                            <button 
                                className="modal-close"
                                onClick={() => {
                                    setShow2FASetup(false);
                                    setQrCode(null);
                                    setTwoFactorSecret(null);
                                    setVerificationCode('');
                                }}
                            >
                                ×
                            </button>
                        </div>
                        <div className="modal-body">
                            {qrCode ? (
                                <>
                                    <p>Scan this QR code with Google Authenticator or any compatible authenticator app:</p>
                                    <div style={{ textAlign: 'center', margin: '20px 0' }}>
                                        <img src={qrCode} alt="2FA QR Code" style={{ maxWidth: '300px', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '10px', background: 'white' }} />
                                    </div>
                                    <p style={{ fontSize: '0.875rem', color: '#b9bbbe', marginBottom: '20px' }}>
                                        Or enter this code manually: <strong style={{ color: '#ffffff', fontFamily: 'monospace' }}>{twoFactorSecret}</strong>
                                    </p>
                                    <p style={{ marginBottom: '15px' }}>Enter the 6-digit code from your authenticator app:</p>
                                    <input
                                        type="text"
                                        className="edit-input"
                                        value={verificationCode}
                                        onChange={(e) => {
                                            const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                                            setVerificationCode(value);
                                        }}
                                        placeholder="000000"
                                        maxLength={6}
                                        style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.5rem', fontFamily: 'monospace', marginBottom: '20px' }}
                                    />
                                    <div className="modal-actions">
                                        <button 
                                            className="modal-btn secondary"
                                            onClick={() => {
                                                setShow2FASetup(false);
                                                setQrCode(null);
                                                setTwoFactorSecret(null);
                                                setVerificationCode('');
                                            }}
                                            disabled={verifying}
                                        >
                                            Cancel
                                        </button>
                                        <button 
                                            className="modal-btn primary"
                                            onClick={handleVerify2FA}
                                            disabled={verifying || verificationCode.length !== 6}
                                        >
                                            {verifying ? 'Verifying...' : 'Verify & Enable'}
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <p>Click "Generate QR Code" to start setting up 2FA with Google Authenticator.</p>
                                    <div className="modal-actions">
                                        <button 
                                            className="modal-btn secondary"
                                            onClick={() => {
                                                setShow2FASetup(false);
                                                setQrCode(null);
                                                setTwoFactorSecret(null);
                                                setVerificationCode('');
                                            }}
                                        >
                                            Cancel
                                        </button>
                                        <button 
                                            className="modal-btn primary"
                                            onClick={handleSetup2FA}
                                            disabled={generatingQR}
                                        >
                                            {generatingQR ? 'Generating...' : 'Generate QR Code'}
                                        </button>
                                    </div>
                                </>
                            )}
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
