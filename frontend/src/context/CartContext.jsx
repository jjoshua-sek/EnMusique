import React, { createContext, useState, useContext, useEffect } from 'react';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
    const { user, isAuthenticated } = useAuth();
    const [cartItems, setCartItems] = useState([]);
    const [cartCount, setCartCount] = useState(0);
    const [loading, setLoading] = useState(false);

    // Fetch cart items when user is authenticated
    useEffect(() => {
        if (isAuthenticated() && user?.id) {
            fetchCartItems();
        } else {
            setCartItems([]);
            setCartCount(0);
        }
    }, [user, isAuthenticated]);

    const fetchCartItems = async () => {
        if (!user?.id) return;

        setLoading(true);
        try {
            const response = await fetch(`http://localhost:8800/cart?userId=${user.id}`);
            if (response.ok) {
                const data = await response.json();
                setCartItems(data);
                setCartCount(data.length);
            }
        } catch (error) {
            console.error('Error fetching cart items:', error);
        } finally {
            setLoading(false);
        }
    };

    const refreshCart = () => {
        if (isAuthenticated() && user?.id) {
            fetchCartItems();
        }
    };

    const value = {
        cartItems,
        cartCount,
        loading,
        refreshCart
    };

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
    const context = useContext(CartContext);
    if (!context) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
};

