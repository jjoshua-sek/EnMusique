-- Cart System SQL Tables
-- Database: marketplace

-- 1. Cart Table: Stores items currently in user's shopping cart
CREATE TABLE IF NOT EXISTS cart (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    album_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    price_at_time DECIMAL(10, 2) NOT NULL, -- Price when item was added (in case prices change)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_album (user_id, album_id), -- Prevents duplicate items in cart
    INDEX idx_user_id (user_id),
    INDEX idx_album_id (album_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Orders Table: Stores completed orders with delivery information
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    order_number VARCHAR(50) UNIQUE NOT NULL, -- Unique order identifier
    total_amount DECIMAL(10, 2) NOT NULL,
    delivery_mode ENUM('standard', 'express', 'pickup') NOT NULL DEFAULT 'standard',
    delivery_address TEXT,
    delivery_fee DECIMAL(10, 2) DEFAULT 0.00,
    status ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
    payment_status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_order_number (order_number),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Order Items Table: Stores individual items in each order
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    album_id INT NOT NULL,
    quantity INT NOT NULL,
    price_at_purchase DECIMAL(10, 2) NOT NULL, -- Price at time of purchase
    subtotal DECIMAL(10, 2) NOT NULL, -- quantity * price_at_purchase
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE CASCADE,
    INDEX idx_order_id (order_id),
    INDEX idx_album_id (album_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Optional: Delivery Modes Reference Table (if you want to manage delivery options dynamically)
CREATE TABLE IF NOT EXISTS delivery_modes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mode_name VARCHAR(50) UNIQUE NOT NULL, -- 'standard', 'express', 'pickup'
    description TEXT,
    base_fee DECIMAL(10, 2) DEFAULT 0.00,
    estimated_days INT, -- Estimated delivery time in days
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default delivery modes
INSERT INTO delivery_modes (mode_name, description, base_fee, estimated_days) VALUES
('standard', 'Standard delivery (5-7 business days)', 5.00, 6),
('express', 'Express delivery (2-3 business days)', 15.00, 3),
('pickup', 'Store pickup (no delivery fee)', 0.00, 0)
ON DUPLICATE KEY UPDATE mode_name=mode_name;

-- Example queries for reference:

-- Get user's cart with album details
-- SELECT c.*, a.prod_name, a.image, a.price, a.stock 
-- FROM cart c 
-- JOIN albums a ON c.album_id = a.id 
-- WHERE c.user_id = ?;

-- Get user's orders with order items
-- SELECT o.*, oi.album_id, oi.quantity, oi.price_at_purchase, a.prod_name, a.image
-- FROM orders o
-- JOIN order_items oi ON o.id = oi.order_id
-- JOIN albums a ON oi.album_id = a.id
-- WHERE o.user_id = ?
-- ORDER BY o.created_at DESC;

