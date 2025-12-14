import React, { useState, useEffect, useRef } from 'react';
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

    const handle2FACodeChange = (index, value) => {
        // Only allow single digit
        if (value.length > 1) return;
        
        const newCode = [...twoFactorCode];
        newCode[index] = value.replace(/\D/g, '');
        setTwoFactorCode(newCode);
        
        // Auto-focus next input
        if (value && index < 5) {
            twoFactorInputRefs.current[index + 1]?.current?.focus();
        }
    };

    const handle2FAKeyDown = (index, e) => {
        // Handle backspace to go to previous input
        if (e.key === 'Backspace' && !twoFactorCode[index] && index > 0) {
            twoFactorInputRefs.current[index - 1]?.current?.focus();
        }
        // Handle paste
        if (e.key === 'v' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            navigator.clipboard.readText().then(text => {
                const digits = text.replace(/\D/g, '').slice(0, 6).split('');
                const newCode = [...twoFactorCode];
                digits.forEach((digit, i) => {
                    if (i < 6) newCode[i] = digit;
                });
                setTwoFactorCode(newCode);
                        // Focus the last filled input or the 6th one
                        const lastIndex = Math.min(digits.length - 1, 5);
                        twoFactorInputRefs.current[lastIndex]?.current?.focus();
            });
        }
    };
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });
    const [errors, setErrors] = useState({});
    const [requires2FA, setRequires2FA] = useState(false);
    const [pendingUserId, setPendingUserId] = useState(null);
    const [twoFactorCode, setTwoFactorCode] = useState(['', '', '', '', '', '']);
    const twoFactorInputRefs = useRef([...Array(6)].map(() => React.createRef()));
    const [verifying2FA, setVerifying2FA] = useState(false);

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
        
        if (requires2FA) {
            // Verify 2FA code
            const code = twoFactorCode.join('');
            if (code.length !== 6) {
                showAlert('Please enter the complete 6-digit code');
                return;
            }
            
            setVerifying2FA(true);
            try {
                const response = await fetch('http://localhost:8800/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        ...formData,
                        twoFactorToken: code
                    }),
                });

                const data = await response.json();

                if (response.ok && data.user) {
                    // Store user data in auth context
                    login(data.user);
                    showAlert(data.message || 'Login successful');
                    // Redirect to home page after successful login
                    navigate('/');
                } else {
                    showAlert(data.message || 'Invalid 2FA code. Please try again.');
                    // Clear the code inputs
                    setTwoFactorCode(['', '', '', '', '', '']);
                    twoFactorInputRefs.current[0]?.current?.focus();
                }
            } catch (error) {
                console.error('Error during 2FA verification:', error);
                showAlert('An error occurred during verification.');
            } finally {
                setVerifying2FA(false);
            }
            return;
        }
        
        if (validateForm()) {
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
                    if (data.requires2FA) {
                        // 2FA is required
                        setRequires2FA(true);
                        setPendingUserId(data.userId);
                        // Focus first 2FA input
                        setTimeout(() => {
                            twoFactorInputRefs.current[0]?.current?.focus();
                        }, 100);
                    } else if (data.user) {
                        // No 2FA, login successful
                        login(data.user);
                        showAlert(data.message || 'Login successful');
                        navigate('/');
                    }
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

                {!requires2FA ? (
                    <div className="form-group">
                        <label htmlFor="email">Email:</label>
                        <input
                            type="email"
                            id="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            className={errors.email ? 'input-error' : ''}
                            disabled={verifying2FA}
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
                            disabled={verifying2FA}
                        />
                        {errors.password && <p className="error-message">{errors.password}</p>}

                        <button type="submit" disabled={verifying2FA}>Login</button>
                    </div>
                ) : (
                    <div className="form-group">
                        <h3 style={{ marginBottom: '20px', color: '#ffffff' }}>Enter 2FA Code</h3>
                        <p style={{ marginBottom: '20px', color: '#b9bbbe', fontSize: '0.875rem' }}>
                            Please enter the 6-digit code from your authenticator app
                        </p>
                        <div className="two-factor-inputs">
                            {twoFactorCode.map((digit, index) => (
                                <input
                                    key={index}
                                    ref={twoFactorInputRefs.current[index]}
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={1}
                                    value={digit}
                                    onChange={(e) => handle2FACodeChange(index, e.target.value)}
                                    onKeyDown={(e) => handle2FAKeyDown(index, e)}
                                    className="two-factor-digit"
                                    disabled={verifying2FA}
                                />
                            ))}
                        </div>
                        <button type="submit" disabled={verifying2FA || twoFactorCode.join('').length !== 6} style={{ marginTop: '20px' }}>
                            {verifying2FA ? 'Verifying...' : 'Verify & Login'}
                        </button>
                        <button 
                            type="button" 
                            onClick={() => {
                                setRequires2FA(false);
                                setTwoFactorCode(['', '', '', '', '', '']);
                                setPendingUserId(null);
                            }}
                            style={{ marginTop: '10px', background: 'transparent', border: 'none', color: '#b9bbbe', cursor: 'pointer', textDecoration: 'underline' }}
                            disabled={verifying2FA}
                        >
                            Back to login
                        </button>
                    </div>
                )}
            </form>
            {!requires2FA && (
                <div className="login-link-container">
                    <Link to="/signup" className="login-link">Don't have an account?</Link>
                </div>
            )}
        </div>
    );
};

export default Login;

