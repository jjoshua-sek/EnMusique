import React, { useState } from 'react';
import './SignUp.css';

const SignUp = () => {
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
        email: '',
        username: '',
        password: '',
        contactNumber: '',
        homeAddress: '',
    });
    const [errors, setErrors] = useState({});

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    const validateStep = () => {
        const newErrors = {};
        if (step === 1) {
            if (!formData.email) {
                newErrors.email = 'Email is required';
            } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
                newErrors.email = 'Email is invalid';
            }
        } else if (step === 2) {
            if (!formData.username) {
                newErrors.username = 'Username is required';
            }
            if (!formData.password) {
                newErrors.password = 'Password is required';
            } else if (formData.password.length < 6) {
                newErrors.password = 'Password must be at least 6 characters';
            }
        } else if (step === 3) {
            if (!formData.contactNumber) {
                newErrors.contactNumber = 'Contact number is required';
            } else if (!/^\d{10}$/.test(formData.contactNumber)) {
                newErrors.contactNumber = 'Contact number is invalid (10 digits)';
            }
        } else if (step === 4) {
            if (!formData.homeAddress) {
                newErrors.homeAddress = 'Home address is required';
            }
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const nextStep = () => {
        if (validateStep()) {
            setStep((prevStep) => prevStep + 1);
        }
    };

    const prevStep = () => {
        setStep((prevStep) => prevStep - 1);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (validateStep()) {
            // Here you would typically send the formData to your backend
            try {
                const response = await fetch('http://localhost:8800/register', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(formData),
                });

                const data = await response.json();

                if (response.ok) {
                    alert(data.message);
                    // Optionally redirect to login or home page after successful signup
                    // navigate('/login');
                } else {
                    alert(data.message || 'Registration failed');
                }
            } catch (error) {
                console.error('Error during registration:', error);
                alert('An error occurred during registration.');
            }
            // TODO: Integrate with backend API
        }
    };

    return (
        <div className="signup-container">
            <form onSubmit={handleSubmit} className="signup-form">
                <h2>SIGN UP - Step {step} of 4</h2>

                {step === 1 && (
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
                        <button type="button" onClick={nextStep}>Next</button>
                    </div>
                )}

                {step === 2 && (
                    <div className="form-group">
                        <label htmlFor="username">Username:</label>
                        <input
                            type="text"
                            id="username"
                            name="username"
                            value={formData.username}
                            onChange={handleChange}
                            className={errors.username ? 'input-error' : ''}
                        />
                        {errors.username && <p className="error-message">{errors.username}</p>}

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

                        <div className="form-navigation">
                            <button type="button" onClick={prevStep}>Previous</button>
                            <button type="button" onClick={nextStep}>Next</button>
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <div className="form-group">
                        <label htmlFor="contactNumber">Contact Number:</label>
                        <input
                            type="text"
                            id="contactNumber"
                            name="contactNumber"
                            value={formData.contactNumber}
                            onChange={handleChange}
                            className={errors.contactNumber ? 'input-error' : ''}
                        />
                        {errors.contactNumber && <p className="error-message">{errors.contactNumber}</p>}

                        <div className="form-navigation">
                            <button type="button" onClick={prevStep}>Previous</button>
                            <button type="button" onClick={nextStep}>Next</button>
                        </div>
                    </div>
                )}

                {step === 4 && (
                    <div className="form-group">
                        <label htmlFor="homeAddress">Home Address:</label>
                        <input
                            type="text"
                            id="homeAddress"
                            name="homeAddress"
                            value={formData.homeAddress}
                            onChange={handleChange}
                            className={errors.homeAddress ? 'input-error' : ''}
                        />
                        {errors.homeAddress && <p className="error-message">{errors.homeAddress}</p>}

                        <div className="form-navigation">
                            <button type="button" onClick={prevStep}>Previous</button>
                            <button type="submit">Submit</button>
                        </div>
                    </div>
                )}
            </form>
        </div>
    );
};

export default SignUp;
