import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../context/AlertContext';
import { useNavigate } from 'react-router-dom';
import './UserManagement.css';

const ManageProducts = () => {
    const { user, isAdmin } = useAuth();
    const { showAlert, showConfirmAlert } = useAlert();
    const navigate = useNavigate();
    const [productType, setProductType] = useState('album'); // 'album' or 'instrument'
    const [albums, setAlbums] = useState([]);
    const [instruments, setInstruments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editingProduct, setEditingProduct] = useState(null);
    const [formData, setFormData] = useState({});
    const [errors, setErrors] = useState({});

    // Redirect if not admin
    useEffect(() => {
        if (!isAdmin()) {
            navigate('/');
        }
    }, [isAdmin, navigate]);

    const fetchAlbums = useCallback(async () => {
        try {
            const res = await axios.get('http://localhost:8800/albums');
            setAlbums(res.data);
        } catch (err) {
            console.error('Error fetching albums:', err);
            showAlert(err.response?.data?.message || 'Failed to fetch albums');
        }
    }, []);

    const fetchInstruments = useCallback(async () => {
        try {
            const res = await axios.get('http://localhost:8800/instruments');
            setInstruments(res.data);
        } catch (err) {
            console.error('Error fetching instruments:', err);
            showAlert(err.response?.data?.message || 'Failed to fetch instruments');
        }
    }, []);

    useEffect(() => {
        if (isAdmin()) {
            setLoading(true);
            Promise.all([fetchAlbums(), fetchInstruments()]).finally(() => {
                setLoading(false);
            });
        }
    }, [isAdmin, fetchAlbums, fetchInstruments]);

    const handleProductTypeChange = (e) => {
        setProductType(e.target.value);
        setEditingProduct(null);
        setFormData({});
        setErrors({});
    };

    const handleEdit = (product) => {
        setEditingProduct(product);
        if (productType === 'album') {
            setFormData({
                prod_name: product.prod_name || '',
                prod_description: product.prod_description || '',
                genre: product.genre || '',
                price: product.price || '',
                songs: product.songs || '',
                stock: product.stock || 0,
                image: null // Will keep existing image if not changed
            });
        } else {
            setFormData({
                name: product.name || '',
                type: product.type || 'guitar',
                description: product.description || '',
                price: product.price || '',
                stock: product.stock || 0,
                image: null // Will keep existing image if not changed
            });
        }
        setErrors({});
    };

    const handleChange = (e) => {
        const { name, value, type, files } = e.target;
        if (type === 'file') {
            setFormData(prev => ({
                ...prev,
                [name]: files[0]
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: value
            }));
        }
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
        if (productType === 'album') {
            if (!formData.prod_name) newErrors.prod_name = 'Product name is required';
            if (!formData.price) newErrors.price = 'Price is required';
            if (formData.price && (isNaN(formData.price) || parseFloat(formData.price) < 0)) {
                newErrors.price = 'Price must be a valid number';
            }
            if (formData.stock !== undefined && (isNaN(formData.stock) || parseInt(formData.stock) < 0)) {
                newErrors.stock = 'Stock must be a valid number';
            }
        } else {
            if (!formData.name) newErrors.name = 'Instrument name is required';
            if (!formData.type) newErrors.type = 'Type is required';
            if (!formData.description) newErrors.description = 'Description is required';
            if (!formData.price) newErrors.price = 'Price is required';
            if (formData.price && (isNaN(formData.price) || parseFloat(formData.price) < 0)) {
                newErrors.price = 'Price must be a valid number';
            }
            if (formData.stock !== undefined && (isNaN(formData.stock) || parseInt(formData.stock) < 0)) {
                newErrors.stock = 'Stock must be a valid number';
            }
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        if (!validateForm()) return;

        try {
            const productId = editingProduct.id;
            let updateData = { ...formData };
            delete updateData.image; // Remove image from data, handle separately

            if (productType === 'album') {
                // Ensure numeric types for price and stock
                updateData.price = parseFloat(updateData.price);
                updateData.stock = parseInt(updateData.stock, 10);
                
                // If new image is selected, send as FormData
                if (formData.image && formData.image instanceof File) {
                    const imageFormData = new FormData();
                    imageFormData.append('prod_name', updateData.prod_name);
                    imageFormData.append('prod_description', updateData.prod_description || '');
                    imageFormData.append('genre', updateData.genre || '');
                    imageFormData.append('price', updateData.price.toString());
                    imageFormData.append('songs', updateData.songs || '');
                    imageFormData.append('stock', updateData.stock.toString());
                    imageFormData.append('image', formData.image);
                    
                    await axios.put(`http://localhost:8800/albums/${productId}`, imageFormData, {
                        headers: {
                            'user-id': user?.id,
                            'Content-Type': 'multipart/form-data'
                        }
                    });
                } else {
                    // Keep existing image - send as JSON with proper types
                    updateData.image = editingProduct.image;
                    await axios.put(`http://localhost:8800/albums/${productId}`, updateData, {
                        headers: {
                            'user-id': user?.id,
                            'Content-Type': 'application/json'
                        }
                    });
                }
                showAlert('Album updated successfully!');
            } else {
                // For instruments, send FormData if image is being updated
                if (formData.image) {
                    const imageFormData = new FormData();
                    imageFormData.append('name', updateData.name);
                    imageFormData.append('type', updateData.type);
                    imageFormData.append('description', updateData.description);
                    imageFormData.append('price', updateData.price);
                    imageFormData.append('stock', updateData.stock);
                    imageFormData.append('image', formData.image);
                    
                    await axios.put(`http://localhost:8800/instruments/${productId}`, imageFormData, {
                        headers: {
                            'user-id': user?.id,
                            'Content-Type': 'multipart/form-data'
                        }
                    });
                } else {
                    // Keep existing image
                    updateData.image = editingProduct.image;
                    await axios.put(`http://localhost:8800/instruments/${productId}`, updateData, {
                        headers: {
                            'user-id': user?.id
                        }
                    });
                }
                showAlert('Instrument updated successfully!');
            }

            setEditingProduct(null);
            setFormData({});
            if (productType === 'album') {
                fetchAlbums();
            } else {
                fetchInstruments();
            }
        } catch (err) {
            console.error('Error updating product:', err);
            showAlert(err.response?.data?.message || 'Failed to update product');
        }
    };

    const handleDelete = async (productId) => {
        showConfirmAlert(
            'Are you sure you want to delete this product? This action cannot be undone.',
            async () => {
                try {
                    if (productType === 'album') {
                        await axios.delete(`http://localhost:8800/albums/${productId}`, {
                            headers: {
                                'user-id': user?.id
                            }
                        });
                        showAlert('Album deleted successfully!');
                        fetchAlbums();
                    } else {
                        await axios.delete(`http://localhost:8800/instruments/${productId}`, {
                            headers: {
                                'user-id': user?.id
                            }
                        });
                        showAlert('Instrument deleted successfully!');
                        fetchInstruments();
                    }
                } catch (err) {
                    console.error('Error deleting product:', err);
                    showAlert(err.response?.data?.message || 'Failed to delete product');
                }
            }
        );
    };

    const handleCancel = () => {
        setEditingProduct(null);
        setFormData({});
        setErrors({});
    };

    if (!isAdmin()) {
        return null;
    }

    if (loading) {
        return <div className="user-management-container"><p>Loading products...</p></div>;
    }

    const currentProducts = productType === 'album' ? albums : instruments;

    return (
        <div className="user-management-container">
            <div className="user-management-header">
                <h1>Manage Products</h1>
                <div className="product-type-selector">
                    <label>Product Type: </label>
                    <select value={productType} onChange={handleProductTypeChange}>
                        <option value="album">Albums</option>
                        <option value="instrument">Instruments</option>
                    </select>
                </div>
            </div>

            {editingProduct && (
                <div className="create-admin-form">
                    <h2>Edit {productType === 'album' ? 'Album' : 'Instrument'}</h2>
                    <form onSubmit={handleUpdate}>
                        {productType === 'album' ? (
                            <>
                                <div className="form-group">
                                    <label>Product Name: *</label>
                                    <input
                                        type="text"
                                        name="prod_name"
                                        value={formData.prod_name}
                                        onChange={handleChange}
                                        className={errors.prod_name ? 'input-error' : ''}
                                    />
                                    {errors.prod_name && <span className="error-message">{errors.prod_name}</span>}
                                </div>

                                <div className="form-group">
                                    <label>Description:</label>
                                    <textarea
                                        name="prod_description"
                                        value={formData.prod_description}
                                        onChange={handleChange}
                                        rows="4"
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Genre:</label>
                                    <input
                                        type="text"
                                        name="genre"
                                        value={formData.genre}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Price: *</label>
                                    <input
                                        type="number"
                                        name="price"
                                        value={formData.price}
                                        onChange={handleChange}
                                        step="0.01"
                                        min="0"
                                        className={errors.price ? 'input-error' : ''}
                                    />
                                    {errors.price && <span className="error-message">{errors.price}</span>}
                                </div>

                                <div className="form-group">
                                    <label>Songs (comma-separated):</label>
                                    <textarea
                                        name="songs"
                                        value={formData.songs}
                                        onChange={handleChange}
                                        rows="3"
                                        placeholder="Song 1, Song 2, Song 3"
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Stock: *</label>
                                    <input
                                        type="number"
                                        name="stock"
                                        value={formData.stock}
                                        onChange={handleChange}
                                        min="0"
                                        className={errors.stock ? 'input-error' : ''}
                                    />
                                    {errors.stock && <span className="error-message">{errors.stock}</span>}
                                </div>

                                <div className="form-group">
                                    <label>Image (leave empty to keep current):</label>
                                    <input
                                        type="file"
                                        name="image"
                                        onChange={handleChange}
                                        accept="image/*"
                                    />
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="form-group">
                                    <label>Instrument Name: *</label>
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        className={errors.name ? 'input-error' : ''}
                                    />
                                    {errors.name && <span className="error-message">{errors.name}</span>}
                                </div>

                                <div className="form-group">
                                    <label>Type: *</label>
                                    <select
                                        name="type"
                                        value={formData.type}
                                        onChange={handleChange}
                                    >
                                        <option value="guitar">Guitar</option>
                                        <option value="piano">Piano</option>
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label>Description: *</label>
                                    <textarea
                                        name="description"
                                        value={formData.description}
                                        onChange={handleChange}
                                        rows="4"
                                        className={errors.description ? 'input-error' : ''}
                                    />
                                    {errors.description && <span className="error-message">{errors.description}</span>}
                                </div>

                                <div className="form-group">
                                    <label>Price: *</label>
                                    <input
                                        type="number"
                                        name="price"
                                        value={formData.price}
                                        onChange={handleChange}
                                        step="0.01"
                                        min="0"
                                        className={errors.price ? 'input-error' : ''}
                                    />
                                    {errors.price && <span className="error-message">{errors.price}</span>}
                                </div>

                                <div className="form-group">
                                    <label>Stock: *</label>
                                    <input
                                        type="number"
                                        name="stock"
                                        value={formData.stock}
                                        onChange={handleChange}
                                        min="0"
                                        className={errors.stock ? 'input-error' : ''}
                                    />
                                    {errors.stock && <span className="error-message">{errors.stock}</span>}
                                </div>

                                <div className="form-group">
                                    <label>Image (leave empty to keep current):</label>
                                    <input
                                        type="file"
                                        name="image"
                                        onChange={handleChange}
                                        accept="image/*"
                                    />
                                </div>
                            </>
                        )}

                        <div className="form-actions">
                            <button type="submit" className="submit-btn">Update Product</button>
                            <button type="button" className="cancel-btn" onClick={handleCancel}>Cancel</button>
                        </div>
                    </form>
                </div>
            )}

            <div className="users-table-container">
                <table className="users-table">
                    <thead>
                        <tr>
                            {productType === 'album' ? (
                                <>
                                    <th>ID</th>
                                    <th>Name</th>
                                    <th>Genre</th>
                                    <th>Price</th>
                                    <th>Stock</th>
                                    <th>Actions</th>
                                </>
                            ) : (
                                <>
                                    <th>ID</th>
                                    <th>Name</th>
                                    <th>Type</th>
                                    <th>Price</th>
                                    <th>Stock</th>
                                    <th>Actions</th>
                                </>
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {currentProducts.length === 0 ? (
                            <tr>
                                <td colSpan="6" style={{ textAlign: 'center' }}>
                                    No {productType === 'album' ? 'albums' : 'instruments'} found.
                                </td>
                            </tr>
                        ) : (
                            currentProducts.map((product) => (
                                <tr key={product.id}>
                                    <td>{product.id}</td>
                                    <td>{productType === 'album' ? product.prod_name : product.name}</td>
                                    {productType === 'album' ? (
                                        <>
                                            <td>{product.genre || 'N/A'}</td>
                                            <td>${product.price}</td>
                                            <td>{product.stock}</td>
                                        </>
                                    ) : (
                                        <>
                                            <td>{product.type}</td>
                                            <td>${product.price}</td>
                                            <td>{product.stock}</td>
                                        </>
                                    )}
                                    <td>
                                        <button 
                                            className="edit-btn"
                                            onClick={() => handleEdit(product)}
                                        >
                                            Edit
                                        </button>
                                        <button 
                                            className="delete-btn"
                                            onClick={() => handleDelete(product.id)}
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

export default ManageProducts;

