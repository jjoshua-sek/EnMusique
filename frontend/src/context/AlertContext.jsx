import React, { createContext, useContext, useState } from 'react';
import '../styles/Alert.css';

const AlertContext = createContext();

export const useAlert = () => {
    const context = useContext(AlertContext);
    if (!context) {
        throw new Error('useAlert must be used within an AlertProvider');
    }
    return context;
};

export const AlertProvider = ({ children }) => {
    const [alert, setAlert] = useState({ show: false, message: '' });

    const showAlert = (message) => {
        setAlert({ show: true, message });
    };

    const hideAlert = () => {
        setAlert({ show: false, message: '' });
    };

    return (
        <AlertContext.Provider value={{ showAlert, hideAlert }}>
            {children}
            {alert.show && (
                <div className="custom-alert-overlay" onClick={hideAlert}>
                    <div className="custom-alert-popup" onClick={(e) => e.stopPropagation()}>
                        <button 
                            className="custom-alert-close"
                            onClick={hideAlert}
                        >
                            ×
                        </button>
                        <p className="custom-alert-message">{alert.message}</p>
                    </div>
                </div>
            )}
        </AlertContext.Provider>
    );
};

