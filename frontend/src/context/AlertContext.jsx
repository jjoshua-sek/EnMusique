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
    const [alert, setAlert] = useState({ show: false, message: '', type: 'info' });
    const [confirmDialog, setConfirmDialog] = useState({ 
        show: false, 
        message: '', 
        onConfirm: null, 
        onCancel: null 
    });

    const showAlert = (message) => {
        setAlert({ show: true, message, type: 'info' });
    };

    const hideAlert = () => {
        setAlert({ show: false, message: '', type: 'info' });
    };

    const showConfirmAlert = (message, onConfirm, onCancel = null) => {
        setConfirmDialog({
            show: true,
            message,
            onConfirm: () => {
                setConfirmDialog({ show: false, message: '', onConfirm: null, onCancel: null });
                if (onConfirm) onConfirm();
            },
            onCancel: () => {
                setConfirmDialog({ show: false, message: '', onConfirm: null, onCancel: null });
                if (onCancel) onCancel();
            }
        });
    };

    return (
        <AlertContext.Provider value={{ showAlert, hideAlert, showConfirmAlert }}>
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
            {confirmDialog.show && (
                <div className="custom-alert-overlay" onClick={confirmDialog.onCancel}>
                    <div className="custom-alert-popup custom-confirm-popup" onClick={(e) => e.stopPropagation()}>
                        <p className="custom-alert-message">{confirmDialog.message}</p>
                        <div className="custom-confirm-buttons">
                            <button 
                                className="custom-confirm-btn custom-confirm-cancel"
                                onClick={confirmDialog.onCancel}
                            >
                                Cancel
                            </button>
                            <button 
                                className="custom-confirm-btn custom-confirm-ok"
                                onClick={confirmDialog.onConfirm}
                            >
                                Confirm
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AlertContext.Provider>
    );
};

