import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAlert } from '../context/AlertContext';
import './SignUp.css';

const SignUp = () => {
    const navigate = useNavigate();
    const { showAlert } = useAlert();
    
    useEffect(() => {
        // Prevent scrolling on the body when signup page is mounted
        document.body.style.overflow = 'hidden';
        
        // Cleanup: restore scrolling when component unmounts
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, []);
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
        email: '',
        username: '',
        password: '',
        countryCode: '+1',
        contactNumber: '',
        homeAddress: '',
    });
    const [errors, setErrors] = useState({});
    const [registrationSuccess, setRegistrationSuccess] = useState(false);
    const [checkingAvailability, setCheckingAvailability] = useState(false);

    // Country codes with flags and dial codes
    const countries = [
        { code: '+1', flag: '🇺🇸', name: 'United States' },
        { code: '+1', flag: '🇨🇦', name: 'Canada' },
        { code: '+44', flag: '🇬🇧', name: 'United Kingdom' },
        { code: '+61', flag: '🇦🇺', name: 'Australia' },
        { code: '+49', flag: '🇩🇪', name: 'Germany' },
        { code: '+33', flag: '🇫🇷', name: 'France' },
        { code: '+39', flag: '🇮🇹', name: 'Italy' },
        { code: '+34', flag: '🇪🇸', name: 'Spain' },
        { code: '+31', flag: '🇳🇱', name: 'Netherlands' },
        { code: '+32', flag: '🇧🇪', name: 'Belgium' },
        { code: '+41', flag: '🇨🇭', name: 'Switzerland' },
        { code: '+46', flag: '🇸🇪', name: 'Sweden' },
        { code: '+47', flag: '🇳🇴', name: 'Norway' },
        { code: '+45', flag: '🇩🇰', name: 'Denmark' },
        { code: '+358', flag: '🇫🇮', name: 'Finland' },
        { code: '+81', flag: '🇯🇵', name: 'Japan' },
        { code: '+82', flag: '🇰🇷', name: 'South Korea' },
        { code: '+86', flag: '🇨🇳', name: 'China' },
        { code: '+91', flag: '🇮🇳', name: 'India' },
        { code: '+65', flag: '🇸🇬', name: 'Singapore' },
        { code: '+60', flag: '🇲🇾', name: 'Malaysia' },
        { code: '+66', flag: '🇹🇭', name: 'Thailand' },
        { code: '+84', flag: '🇻🇳', name: 'Vietnam' },
        { code: '+62', flag: '🇮🇩', name: 'Indonesia' },
        { code: '+63', flag: '🇵🇭', name: 'Philippines' },
        { code: '+55', flag: '🇧🇷', name: 'Brazil' },
        { code: '+52', flag: '🇲🇽', name: 'Mexico' },
        { code: '+54', flag: '🇦🇷', name: 'Argentina' },
        { code: '+27', flag: '🇿🇦', name: 'South Africa' },
        { code: '+971', flag: '🇦🇪', name: 'United Arab Emirates' },
        { code: '+966', flag: '🇸🇦', name: 'Saudi Arabia' },
        { code: '+20', flag: '🇪🇬', name: 'Egypt' },
        { code: '+7', flag: '🇷🇺', name: 'Russia' },
        { code: '+90', flag: '🇹🇷', name: 'Turkey' },
        { code: '+48', flag: '🇵🇱', name: 'Poland' },
        { code: '+420', flag: '🇨🇿', name: 'Czech Republic' },
        { code: '+36', flag: '🇭🇺', name: 'Hungary' },
        { code: '+40', flag: '🇷🇴', name: 'Romania' },
        { code: '+351', flag: '🇵🇹', name: 'Portugal' },
        { code: '+30', flag: '🇬🇷', name: 'Greece' },
    ];

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    const handleCountryChange = (e) => {
        setFormData({ ...formData, countryCode: e.target.value });
    };

    const handleKeyDown = async (e) => {
        // Prevent form submission on Enter key unless validation passes
        if (e.key === 'Enter') {
            e.preventDefault();
            if (step < 4) {
                await nextStep();
            } else {
                // Only submit on last step if form is valid
                const isValid = await validateStep();
                if (isValid) {
                    handleSubmit(e);
                }
            }
        }
    };

    const checkEmailExists = async (email) => {
        try {
            const response = await fetch(`http://localhost:8800/check-email?email=${encodeURIComponent(email)}`);
            const data = await response.json();
            return data.exists || false;
        } catch (error) {
            console.error('Error checking email:', error);
            return false;
        }
    };

    const checkUsernameExists = async (username) => {
        try {
            const response = await fetch(`http://localhost:8800/check-username?username=${encodeURIComponent(username)}`);
            const data = await response.json();
            return data.exists || false;
        } catch (error) {
            console.error('Error checking username:', error);
            return false;
        }
    };

    const checkContactExists = async (contactNumber) => {
        try {
            // Combine country code with contact number for checking
            const fullContactNumber = `${formData.countryCode}${contactNumber}`;
            const response = await fetch(`http://localhost:8800/check-contact?contactNumber=${encodeURIComponent(fullContactNumber)}`);
            const data = await response.json();
            return data.exists || false;
        } catch (error) {
            console.error('Error checking contact number:', error);
            return false;
        }
    };

    const validateStep = async () => {
        const newErrors = {};
        if (step === 1) {
            if (!formData.email) {
                newErrors.email = 'Email is required';
            } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
                newErrors.email = 'Email is invalid';
            } else {
                // Check if email already exists
                setCheckingAvailability(true);
                const emailExists = await checkEmailExists(formData.email);
                setCheckingAvailability(false);
                if (emailExists) {
                    newErrors.email = 'This email is already registered';
                }
            }
        } else if (step === 2) {
            if (!formData.username) {
                newErrors.username = 'Username is required';
            } else if (formData.username.length > 12) {
                newErrors.username = 'Username must be 12 characters or less';
            } else {
                // Check if username already exists
                setCheckingAvailability(true);
                const usernameExists = await checkUsernameExists(formData.username);
                setCheckingAvailability(false);
                if (usernameExists) {
                    newErrors.username = 'This username is already taken';
                }
            }
            if (!formData.password) {
                newErrors.password = 'Password is required';
            } else if (formData.password.length < 6) {
                newErrors.password = 'Password must be at least 6 characters';
            }
        } else if (step === 3) {
            if (!formData.contactNumber) {
                newErrors.contactNumber = 'Contact number is required';
            } else if (!/^\d{7,15}$/.test(formData.contactNumber)) {
                newErrors.contactNumber = 'Contact number must be 7-15 digits';
            } else {
                // Check if contact number already exists
                setCheckingAvailability(true);
                const contactExists = await checkContactExists(formData.contactNumber);
                setCheckingAvailability(false);
                if (contactExists) {
                    newErrors.contactNumber = 'This contact number is already registered';
                }
            }
        } else if (step === 4) {
            if (!formData.homeAddress) {
                newErrors.homeAddress = 'Home address is required';
            }
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const nextStep = async () => {
        const isValid = await validateStep();
        if (isValid) {
            setStep((prevStep) => prevStep + 1);
        }
    };

    const prevStep = () => {
        setStep((prevStep) => prevStep - 1);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const isValid = await validateStep();
        if (isValid) {
            // Double-check email, username, and contact number before final submission
            setCheckingAvailability(true);
            const emailExists = await checkEmailExists(formData.email);
            const usernameExists = await checkUsernameExists(formData.username);
            const contactExists = await checkContactExists(formData.contactNumber);
            setCheckingAvailability(false);

            if (emailExists) {
                setErrors({ email: 'This email is already registered' });
                setStep(1); // Go back to email step
                return;
            }

            if (usernameExists) {
                setErrors({ username: 'This username is already taken' });
                setStep(2); // Go back to username step
                return;
            }

            if (contactExists) {
                setErrors({ contactNumber: 'This contact number is already registered' });
                setStep(3); // Go back to contact number step
                return;
            }

            // Combine country code with contact number for submission
            const submitData = {
                ...formData,
                contactNumber: `${formData.countryCode}${formData.contactNumber}`,
            };
            
            // Here you would typically send the formData to your backend
            try {
                const response = await fetch('http://localhost:8800/register', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(submitData),
                });

                const data = await response.json();

                if (response.ok) {
                    setRegistrationSuccess(true);
                } else {
                    // Handle duplicate errors from backend
                    if (data.message && data.message.toLowerCase().includes('email')) {
                        setErrors({ email: 'This email is already registered' });
                        setStep(1);
                    } else if (data.message && data.message.toLowerCase().includes('username')) {
                        setErrors({ username: 'This username is already taken' });
                        setStep(2);
                    } else if (data.message && data.message.toLowerCase().includes('contact')) {
                        setErrors({ contactNumber: 'This contact number is already registered' });
                        setStep(3);
                    } else {
                        showAlert(data.message || 'Registration failed');
                    }
                }
            } catch (error) {
                console.error('Error during registration:', error);
                showAlert('An error occurred during registration.');
            }
        }
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        // Only allow form submission through the submit button or validated Enter key
        if (step === 4) {
            const isValid = await validateStep();
            if (isValid) {
                handleSubmit(e);
            }
        }
    };

    const handleGoToLogin = () => {
        navigate('/login');
    };

    const handleStayOnPage = () => {
        setRegistrationSuccess(false);
        // Reset form
        setStep(1);
        setFormData({
            email: '',
            username: '',
            password: '',
            countryCode: '+1',
            contactNumber: '',
            homeAddress: '',
        });
        setErrors({});
    };

    if (registrationSuccess) {
        return (
            <div className="signup-container">
                <div className="signup-form success-message">
                    <h2>Registration Successful!</h2>
                    <p className="success-text">Your account has been created successfully.</p>
                    <p className="login-question">Would you like to login now?</p>
                    <div className="success-buttons">
                        <button type="button" onClick={handleGoToLogin} className="login-button">
                            Yes, Login
                        </button>
                        <button type="button" onClick={handleStayOnPage} className="stay-button">
                            Stay Here
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="signup-container">
            <form onSubmit={handleFormSubmit} className="signup-form" onKeyDown={(e) => {
                // Prevent form submission on Enter at form level
                if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
                    e.preventDefault();
                }
            }}>
                <h2>SIGN UP - Step {step} of 4</h2>
                <div className="step-indicator">
                    {[1, 2, 3, 4].map((stepNum) => (
                        <div
                            key={stepNum}
                            className={`step-dot ${stepNum === step ? 'active' : stepNum < step ? 'completed' : ''}`}
                        />
                    ))}
                </div>

                {step === 1 && (
                    <div className="form-group">
                        <label htmlFor="email">Email:</label>
                        <input
                            type="email"
                            id="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            onKeyDown={handleKeyDown}
                            placeholder="example@email.com"
                            className={errors.email ? 'input-error' : ''}
                        />
                        <p className="format-hint">Format: yourname@domain.com</p>
                        {checkingAvailability && step === 1 && <p className="checking-message">Checking availability...</p>}
                        {errors.email && <p className="error-message">{errors.email}</p>}
                        <button type="button" onClick={nextStep} disabled={checkingAvailability}>
                            {checkingAvailability && step === 1 ? 'Checking...' : 'Next'}
                        </button>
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
                            onKeyDown={handleKeyDown}
                            placeholder="johndoe123"
                            className={errors.username ? 'input-error' : ''}
                            maxLength={12}
                        />
                        <p className="format-hint">Format: Letters, numbers, and underscores only (max 12 characters)</p>
                        {checkingAvailability && step === 2 && <p className="checking-message">Checking availability...</p>}
                        {errors.username && <p className="error-message">{errors.username}</p>}

                        <label htmlFor="password">Password:</label>
                        <input
                            type="password"
                            id="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            onKeyDown={handleKeyDown}
                            placeholder="Enter your password"
                            className={errors.password ? 'input-error' : ''}
                        />
                        <p className="format-hint">Format: Minimum 6 characters (letters, numbers, or symbols)</p>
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
                        <div className="phone-input-container">
                            <select
                                id="countryCode"
                                name="countryCode"
                                value={formData.countryCode}
                                onChange={handleCountryChange}
                                className="country-select"
                            >
                                {countries.map((country, index) => (
                                    <option key={index} value={country.code}>
                                        {country.flag} {country.code} {country.name}
                                    </option>
                                ))}
                            </select>
                            <input
                                type="tel"
                                id="contactNumber"
                                name="contactNumber"
                                value={formData.contactNumber}
                                onChange={handleChange}
                                onKeyDown={handleKeyDown}
                                placeholder="1234567890"
                                className={`phone-input ${errors.contactNumber ? 'input-error' : ''}`}
                            />
                        </div>
                        <p className="format-hint">Format: 7-15 digits (without country code)</p>
                        {checkingAvailability && step === 3 && <p className="checking-message">Checking availability...</p>}
                        {errors.contactNumber && <p className="error-message">{errors.contactNumber}</p>}

                        <div className="form-navigation">
                            <button type="button" onClick={prevStep} disabled={checkingAvailability}>Previous</button>
                            <button type="button" onClick={nextStep} disabled={checkingAvailability}>
                                {checkingAvailability && step === 3 ? 'Checking...' : 'Next'}
                            </button>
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
                            onKeyDown={handleKeyDown}
                            placeholder="123 Main St, City, State, ZIP Code"
                            className={errors.homeAddress ? 'input-error' : ''}
                        />
                        <p className="format-hint">Format: Street address, City, State/Province, Postal Code</p>
                        {errors.homeAddress && <p className="error-message">{errors.homeAddress}</p>}

                        <div className="form-navigation">
                            <button type="button" onClick={prevStep}>Previous</button>
                            <button type="submit">Submit</button>
                        </div>
                    </div>
                )}
            </form>
            <div className="signup-link-container">
                <Link to="/login" className="signup-link">Already have an account?</Link>
            </div>
        </div>
    );
};

export default SignUp;
