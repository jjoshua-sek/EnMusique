import React from 'react'
import {useState} from 'react'
import {useEffect} from 'react'
import axios from 'axios'
import {Link} from 'react-router-dom'
import { useLocation } from "react-router-dom";


const Shop = () => {
    const [products, setProducts] = useState([]);
    const location = useLocation();

    useEffect(() => {
        const fetchAllProducts = async () => {
            try {
                const res = await axios.get("http://localhost:8800/albums");
                setProducts(res.data);
            } catch (err) {
                console.log(err);
            }
        };
        fetchAllProducts();
    }, [location.pathname]);

    const handleDelete = async (id) => {
        const confirmed = window.confirm("Are you sure you want to delete this product?");
        if (!confirmed) return;

        try {
            await axios.delete(`http://localhost:8800/albums/${id}`);
            setProducts((prev) => prev.filter((product) => product.id !== id));
        } catch (err) {
            console.log(err);
            alert("Failed to delete the album. Please try again.");
        }
    };

    return (
        <div className="shops-page">
            <div className="shop-grid">
                {products.map((product) => (
                    <div className="shop-item" key={product.id}>
                        {product.image && (
                            <img src={`http://localhost:8800/albumCovers/${product.image}`} alt="" />
                        )}
                        <h2>{product.prod_name}</h2>
                        <p>{product.prod_description}</p>
                        <span>{product.price}</span>
                        <div className="shop-actions">
                            <button className="update-button">
                                <Link to={`/Update/${product.id}`}>Update</Link>
                            </button>
                            <button className="delete-button" onClick={() => handleDelete(product.id)}>
                                Delete
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            <button className="add-product-button">
                <Link to="/Add">Add New Product</Link>
            </button>
        </div>
    );
};

export default Shop