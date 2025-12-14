import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../context/AlertContext';
import './Add.css';

const Add = () => {
    const { isAdmin, user } = useAuth();
    const { showAlert } = useAlert();
    const navigate = useNavigate();
    const [productType, setProductType] = useState('album'); // 'album' or 'instrument'
    const [album, setAlbum] = useState({
        prod_name: "",
        prod_description: "",
        image: null,
        price: "",
        songs: "",
        stock: 0,
        genre: ""
    });
    const [instrument, setInstrument] = useState({
        name: "",
        type: "guitar",
        description: "",
        image: null,
        price: "",
        stock: ""
    });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    // Redirect if not admin
    React.useEffect(() => {
        if (!isAdmin()) {
            navigate('/');
        }
    }, [isAdmin, navigate]);

    const handleProductTypeChange = (e) => {
        setProductType(e.target.value);
        setErrors({});
    };

    const handleAlbumChange = (e) => {
        if (e.target.name === "image") {
            setAlbum((prev) => ({
                ...prev,
                image: e.target.files[0],
            }));
        } else {
            setAlbum((prev) => ({
                ...prev,
                [e.target.name]: e.target.type === "number" ? Number(e.target.value) : e.target.value,
            }));
        }
        // Clear error for this field
        if (errors[e.target.name]) {
            setErrors(prev => ({
                ...prev,
                [e.target.name]: ''
            }));
        }
    };

    const handleInstrumentChange = (e) => {
        if (e.target.name === "image") {
            setInstrument((prev) => ({
                ...prev,
                image: e.target.files[0],
            }));
        } else {
            const value = e.target.type === "number" ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value;
            setInstrument((prev) => ({
                ...prev,
                [e.target.name]: value,
            }));
        }
        // Clear error for this field
        if (errors[e.target.name]) {
            setErrors(prev => ({
                ...prev,
                [e.target.name]: ''
            }));
        }
    };

    const validateAlbum = () => {
        const newErrors = {};
        if (!album.prod_name.trim()) {
            newErrors.prod_name = "Product name is required";
        }
        if (!album.prod_description.trim()) {
            newErrors.prod_description = "Description is required";
        }
        if (!album.image) {
            newErrors.image = "Image is required";
        }
        if (!album.price || album.price <= 0) {
            newErrors.price = "Price must be greater than 0";
        }
        if (album.stock < 0) {
            newErrors.stock = "Stock cannot be negative";
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const validateInstrument = () => {
        const newErrors = {};
        if (!instrument.name.trim()) {
            newErrors.name = "Instrument name is required";
        }
        if (!instrument.description.trim()) {
            newErrors.description = "Description is required";
        }
        if (!instrument.image) {
            newErrors.image = "Image is required";
        }
        const price = instrument.price === '' ? null : Number(instrument.price);
        if (!price || price <= 0) {
            newErrors.price = "Price must be greater than 0";
        }
        const stock = instrument.stock === '' ? null : Number(instrument.stock);
        if (stock === null || stock < 0) {
            newErrors.stock = "Stock must be 0 or greater";
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleAlbumSubmit = async (e) => {
        e.preventDefault();
        if (!validateAlbum()) {
            return;
        }

        setLoading(true);
        try {
            const formData = new FormData();
            formData.append("prod_name", album.prod_name);
            formData.append("prod_description", album.prod_description);
            formData.append("price", album.price);
            formData.append("songs", JSON.stringify(album.songs.split(',').map(s => s.trim()).filter(s => s)));
            formData.append("stock", album.stock);
            if (album.genre) {
                formData.append("genre", album.genre);
            }
            if (album.image) {
                formData.append("image", album.image);
            }

            await axios.post("http://localhost:8800/albums", formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    'user-id': user?.id
                }
            });
            showAlert('Album added successfully!');
            // Reset form
            setAlbum({
                prod_name: "",
                prod_description: "",
                image: null,
                price: "",
                songs: "",
                stock: 0,
                genre: ""
            });
            setErrors({});
        } catch (err) {
            console.error('Error adding album:', err);
            showAlert(err.response?.data?.message || 'Failed to add album');
        } finally {
            setLoading(false);
        }
    };

    const handleInstrumentSubmit = async (e) => {
        e.preventDefault();
        if (!validateInstrument()) {
            return;
        }

        setLoading(true);
        try {
            const formData = new FormData();
            formData.append("name", instrument.name);
            formData.append("type", instrument.type);
            formData.append("description", instrument.description);
            formData.append("price", instrument.price === '' ? '' : Number(instrument.price));
            formData.append("stock", instrument.stock === '' ? 0 : Number(instrument.stock));
            if (instrument.image) {
                formData.append("image", instrument.image);
            }

            await axios.post("http://localhost:8800/instruments", formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    'user-id': user?.id
                }
            });
            showAlert('Instrument added successfully!');
            // Reset form
            setInstrument({
                name: "",
                type: "guitar",
                description: "",
                image: null,
                price: "",
                stock: ""
            });
            setErrors({});
        } catch (err) {
            console.error('Error adding instrument:', err);
            showAlert(err.response?.data?.message || 'Failed to add instrument');
        } finally {
            setLoading(false);
        }
    };

    if (!isAdmin()) {
        return null;
    }

    return (
        <div className="add-product-container">
            <div className="add-product-header">
                <h1>Add Products</h1>
            </div>

            <div className="product-type-selector">
                <label>Product Type:</label>
                <select value={productType} onChange={handleProductTypeChange}>
                    <option value="album">Album</option>
                    <option value="instrument">Instrument</option>
                </select>
            </div>

            {productType === 'album' ? (
                <div className="add-product-form">
                    <h2>Add New Album</h2>
                    <form onSubmit={handleAlbumSubmit}>
                        <div className="form-group">
                            <label>Product Name: *</label>
                            <input
                                type="text"
                                name="prod_name"
                                value={album.prod_name}
                                onChange={handleAlbumChange}
                                className={errors.prod_name ? 'input-error' : ''}
                                placeholder="Enter album name"
                            />
                            {errors.prod_name && <span className="error-message">{errors.prod_name}</span>}
                        </div>

                        <div className="form-group">
                            <label>Description: *</label>
                            <textarea
                                name="prod_description"
                                value={album.prod_description}
                                onChange={handleAlbumChange}
                                className={errors.prod_description ? 'input-error' : ''}
                                placeholder="Enter album description"
                                rows="4"
                            />
                            {errors.prod_description && <span className="error-message">{errors.prod_description}</span>}
                        </div>

                        <div className="form-group">
                            <label>Image: *</label>
                            <input
                                type="file"
                                name="image"
                                onChange={handleAlbumChange}
                                accept="image/*"
                                className={errors.image ? 'input-error' : ''}
                            />
                            {errors.image && <span className="error-message">{errors.image}</span>}
                        </div>

                        <div className="form-group">
                            <label>Price: *</label>
                            <input
                                type="number"
                                name="price"
                                value={album.price}
                                onChange={handleAlbumChange}
                                className={errors.price ? 'input-error' : ''}
                                placeholder="Enter price"
                                step="0.01"
                                min="0"
                            />
                            {errors.price && <span className="error-message">{errors.price}</span>}
                        </div>

                        <div className="form-group">
                            <label>Songs (comma-separated):</label>
                            <input
                                type="text"
                                name="songs"
                                value={album.songs}
                                onChange={handleAlbumChange}
                                placeholder="Song 1, Song 2, Song 3"
                            />
                        </div>

                        <div className="form-group">
                            <label>Genre:</label>
                            <input
                                type="text"
                                name="genre"
                                value={album.genre}
                                onChange={handleAlbumChange}
                                placeholder="Enter genre"
                            />
                        </div>

                        <div className="form-group">
                            <label>Stock: *</label>
                            <input
                                type="number"
                                name="stock"
                                value={album.stock || ''}
                                onChange={handleAlbumChange}
                                className={errors.stock ? 'input-error' : ''}
                                placeholder="Enter stock quantity"
                                min="0"
                            />
                            {errors.stock && <span className="error-message">{errors.stock}</span>}
                        </div>

                        <button type="submit" className="submit-btn" disabled={loading}>
                            {loading ? 'Adding...' : 'Add Album'}
                        </button>
                    </form>
                </div>
            ) : (
                <div className="add-product-form">
                    <h2>Add New Instrument</h2>
                    <form onSubmit={handleInstrumentSubmit}>
                        <div className="form-group">
                            <label>Instrument Name: *</label>
                            <input
                                type="text"
                                name="name"
                                value={instrument.name}
                                onChange={handleInstrumentChange}
                                className={errors.name ? 'input-error' : ''}
                                placeholder="Enter instrument name"
                            />
                            {errors.name && <span className="error-message">{errors.name}</span>}
                        </div>

                        <div className="form-group">
                            <label>Type: *</label>
                            <select
                                name="type"
                                value={instrument.type}
                                onChange={handleInstrumentChange}
                            >
                                <option value="guitar">Guitar</option>
                                <option value="piano">Piano</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Description: *</label>
                            <textarea
                                name="description"
                                value={instrument.description}
                                onChange={handleInstrumentChange}
                                className={errors.description ? 'input-error' : ''}
                                placeholder="Enter instrument description"
                                rows="4"
                            />
                            {errors.description && <span className="error-message">{errors.description}</span>}
                        </div>

                        <div className="form-group">
                            <label>Image: *</label>
                            <input
                                type="file"
                                name="image"
                                onChange={handleInstrumentChange}
                                accept="image/*"
                                className={errors.image ? 'input-error' : ''}
                            />
                            {errors.image && <span className="error-message">{errors.image}</span>}
                        </div>

                        <div className="form-group">
                            <label>Price: *</label>
                            <input
                                type="number"
                                name="price"
                                value={instrument.price}
                                onChange={handleInstrumentChange}
                                className={errors.price ? 'input-error' : ''}
                                placeholder="Enter price"
                                step="0.01"
                                min="0"
                            />
                            {errors.price && <span className="error-message">{errors.price}</span>}
                        </div>

                        <div className="form-group">
                            <label>Stock: *</label>
                            <input
                                type="number"
                                name="stock"
                                value={instrument.stock}
                                onChange={handleInstrumentChange}
                                className={errors.stock ? 'input-error' : ''}
                                placeholder="Enter stock quantity"
                                min="0"
                            />
                            {errors.stock && <span className="error-message">{errors.stock}</span>}
                        </div>

                        <button type="submit" className="submit-btn" disabled={loading}>
                            {loading ? 'Adding...' : 'Add Instrument'}
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
};

export default Add;
