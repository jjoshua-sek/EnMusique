import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../context/AlertContext';
import { useNavigate } from 'react-router-dom';
import './UserManagement.css';

const UserManagement = () => {
    const { user, isAdmin } = useAuth();
    const { showAlert, showConfirmAlert } = useAlert();
    const navigate = useNavigate();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [formData, setFormData] = useState({
        email: '',
        username: '',
        password: '',
        contactNumber: '',
        homeAddress: ''
    });
    const [errors, setErrors] = useState({});

    // Redirect if not admin
    useEffect(() => {
        if (!isAdmin()) {
            navigate('/');
        }
    }, [isAdmin, navigate]);

    const fetchUsers = useCallback(async () => {
        try {
            setLoading(true);
            const res = await axios.get('http://localhost:8800/users', {
                headers: {
                    'user-id': user?.id
                }
            });
            setUsers(res.data);
        } catch (err) {
            console.error('Error fetching users:', err);
            showAlert(err.response?.data?.message || 'Failed to fetch users');
        } finally {
            setLoading(false);
        }
    }, [user?.id]);

    useEffect(() => {
        if (isAdmin()) {
            fetchUsers();
        }
    }, [isAdmin, fetchUsers]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        // Clear error for this field
        if (errors[name]) {
            setErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const validateForm = () => {
        const newErrors = {};
        if (!formData.email) {
            newErrors.email = 'Email is required';
        } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
            newErrors.email = 'Email is invalid';
        }
        if (!formData.username) {
            newErrors.username = 'Username is required';
        } else if (formData.username.length > 12) {
            newErrors.username = 'Username must be 12 characters or less';
        }
        if (!formData.password) {
            newErrors.password = 'Password is required';
        } else if (formData.password.length < 6) {
            newErrors.password = 'Password must be at least 6 characters';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleCreateAdmin = async (e) => {
        e.preventDefault();
        if (!validateForm()) return;

        try {
            await axios.post('http://localhost:8800/users/admin', {
                ...formData,
                contactNumber: formData.contactNumber || null,
                homeAddress: formData.homeAddress || null,
                userId: user?.id
            }, {
                headers: {
                    'user-id': user?.id
                }
            });
            showAlert('Admin account created successfully!');
            setFormData({
                email: '',
                username: '',
                password: '',
                contactNumber: '',
                homeAddress: ''
            });
            setShowCreateForm(false);
            fetchUsers();
        } catch (err) {
            console.error('Error creating admin:', err);
            showAlert(err.response?.data?.message || 'Failed to create admin account');
        }
    };

    const handleRoleChange = async (userId, newRole) => {
        showConfirmAlert(
            `Are you sure you want to change this user's role to ${newRole}?`,
            async () => {
                try {
                    await axios.put(`http://localhost:8800/users/${userId}/role`, {
                        role: newRole,
                        userId: user?.id
                    }, {
                        headers: {
                            'user-id': user?.id
                        }
                    });
                    showAlert('User role updated successfully!');
                    fetchUsers();
                } catch (err) {
                    console.error('Error updating role:', err);
                    showAlert(err.response?.data?.message || 'Failed to update user role');
                }
            }
        );
    };

    const handleDelete = async (userId) => {
        showConfirmAlert(
            'Are you sure you want to delete this user? This action cannot be undone.',
            async () => {
                try {
                    await axios.delete(`http://localhost:8800/users/${userId}`, {
                        headers: {
                            'user-id': user?.id
                        },
                        data: {
                            userId: user?.id
                        }
                    });
                    showAlert('User deleted successfully!');
                    fetchUsers();
                } catch (err) {
                    console.error('Error deleting user:', err);
                    showAlert(err.response?.data?.message || 'Failed to delete user');
                }
            }
        );
    };

    if (!isAdmin()) {
        return null;
    }

    if (loading) {
        return <div className="user-management-container"><p>Loading users...</p></div>;
    }

    return (
        <div className="user-management-container">
            <div className="user-management-header">
                <h1>User Management</h1>
                <button 
                    className="create-admin-btn"
                    onClick={() => setShowCreateForm(!showCreateForm)}
                >
                    {showCreateForm ? 'Cancel' : 'Create Admin Account'}
                </button>
            </div>

            {showCreateForm && (
                <div className="create-admin-form">
                    <h2>Create New Admin Account</h2>
                    <form onSubmit={handleCreateAdmin}>
                        <div className="form-group">
                            <label>Email: *</label>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                className={errors.email ? 'input-error' : ''}
                            />
                            {errors.email && <span className="error-message">{errors.email}</span>}
                        </div>

                        <div className="form-group">
                            <label>Username: *</label>
                            <input
                                type="text"
                                name="username"
                                value={formData.username}
                                onChange={handleChange}
                                className={errors.username ? 'input-error' : ''}
                                maxLength={12}
                            />
                            {errors.username && <span className="error-message">{errors.username}</span>}
                        </div>

                        <div className="form-group">
                            <label>Password: *</label>
                            <input
                                type="password"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                className={errors.password ? 'input-error' : ''}
                            />
                            {errors.password && <span className="error-message">{errors.password}</span>}
                        </div>

                        <div className="form-group">
                            <label>Contact Number:</label>
                            <input
                                type="text"
                                name="contactNumber"
                                value={formData.contactNumber}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label>Home Address:</label>
                            <input
                                type="text"
                                name="homeAddress"
                                value={formData.homeAddress}
                                onChange={handleChange}
                            />
                        </div>

                        <button type="submit" className="submit-btn">Create Admin</button>
                    </form>
                </div>
            )}

            <div className="users-table-container">
                <table className="users-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Email</th>
                            <th>Username</th>
                            <th>Contact Number</th>
                            <th>Home Address</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.length === 0 ? (
                            <tr>
                                <td colSpan="8" className="no-users">No users found</td>
                            </tr>
                        ) : (
                            users.map((u) => (
                                <tr key={u.id}>
                                    <td>{u.id}</td>
                                    <td>{u.email}</td>
                                    <td>{u.username}</td>
                                    <td>{u.contactNumber || 'N/A'}</td>
                                    <td>{u.homeAddress || 'N/A'}</td>
                                    <td>
                                        <select
                                            value={u.role}
                                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                                            className="role-select"
                                            disabled={u.id === user?.id}
                                        >
                                            <option value="user">User</option>
                                            <option value="admin">Admin</option>
                                        </select>
                                    </td>
                                    <td>
                                        <span className={`status-badge ${u.active === 1 || u.active === true ? 'status-active' : 'status-inactive'}`}>
                                            {u.active === 1 || u.active === true ? 'Activated' : 'Deactivated'}
                                        </span>
                                    </td>
                                    <td>
                                        <button
                                            className="delete-user-btn"
                                            onClick={() => handleDelete(u.id)}
                                            disabled={u.id === user?.id}
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default UserManagement;

