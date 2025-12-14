import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../context/AlertContext';
import './Login.css';

const Login = () => {
    const navigate = useNavigate();
    const { login } = useAuth();
    const { showAlert } = useAlert();

    useEffect(() => {
        // Prevent scrolling on the body when login page is mounted
        document.body.style.overflow = 'hidden';
        
        // Cleanup: restore scrolling when component unmounts
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, []);
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });
    const [errors, setErrors] = useState({});

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    const validateForm = () => {
        const newErrors = {};
        if (!formData.email) {
            newErrors.email = 'Email is required';
        } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
            newErrors.email = 'Email is invalid';
        }
        if (!formData.password) {
            newErrors.password = 'Password is required';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (validateForm()) {
            // Here you would typically send the formData to your backend
            try {
                const response = await fetch('http://localhost:8800/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(formData),
                });

                const data = await response.json();

                if (response.ok) {
                    // Store user data in auth context
                    login(data.user);
                    showAlert(data.message || 'Login successful');
                    // Redirect to home page after successful login
                    navigate('/');
                } else {
                    showAlert(data.message || 'Login failed');
                }
            } catch (error) {
                console.error('Error during login:', error);
                showAlert('An error occurred during login.');
            }
        }
    };

    return (
        <div className="login-container">
            <form onSubmit={handleSubmit} className="login-form">
                <h2>LOGIN</h2>

                <div className="form-group">
                    <label htmlFor="email">Email:</label>
                    <input
                        type="email"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        className={errors.email ? 'input-error' : ''}
                    />
                    {errors.email && <p className="error-message">{errors.email}</p>}

                    <label htmlFor="password">Password:</label>
                    <input
                        type="password"
                        id="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        className={errors.password ? 'input-error' : ''}
                    />
                    {errors.password && <p className="error-message">{errors.password}</p>}

                    <button type="submit">Login</button>
                </div>
            </form>
            <div className="login-link-container">
                <Link to="/signup" className="login-link">Don't have an account?</Link>
            </div>
        </div>
    );
};

export default Login;

