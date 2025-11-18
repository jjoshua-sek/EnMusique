import React from 'react'
import {useState} from 'react'
import {useEffect} from 'react'
import axios from 'axios'
import {Link} from 'react-router-dom'
import { useLocation } from "react-router-dom";


const Shoes = () => {
    const [shoes, setShoes] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const location = useLocation();

    useEffect(() => {
        const fetchAllShoes = async () => {
            try {
                const res = await axios.get("http://localhost:8800/Shoes");
                setShoes(res.data);
            } catch (err) {
                console.log(err);
            }
        };
        fetchAllShoes();
    }, [location.pathname]);

    useEffect(() => {
        if (shoes.length > 0) {
            const interval = setInterval(() => {
                setCurrentIndex((prevIndex) => (prevIndex + 1) % shoes.length);
            }, 3000);

            return () => {
                clearInterval(interval);
            };
        }
    }, [shoes, currentIndex]);

    const handleDelete = async (id) => {
        const confirmed = window.confirm("Are you sure you want to delete this product?");
        if (confirmed) {
            try {
                await axios.delete(`http://localhost:8800/Shoes/${id}`);
                setShoes(shoes.filter((shoe) => shoe.id !== id));
            } catch (err) {
                console.log(err);
            }
        }
    };

    const handleIndicatorClick = (index) => {
        setCurrentIndex(index);
    };

    return (
        <div className="shoes-page">
            <h1>Marketplace</h1>
            <div className="slideshow-container">
                <div className="slides" style={{ transform: `translateX(-${currentIndex * 100}%)` }}>
                    {shoes.map((shoe) => (
                        <div className="shoe-slide" key={shoe.id}>
                            {shoe.image && <img src={shoe.image} alt="" />}
                            <h2>{shoe.prod_name}</h2>
                            <p>{shoe.prod_description}</p>
                            <span>{shoe.price}</span>
                            <div className="shoe-actions">
                                <button className="update-button">
                                    <Link to={`/Update/${shoe.id}`}>Update</Link>
                                </button>
                                <button className="delete-button" onClick={() => handleDelete(shoe.id)}>
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="indicator-container">
                    {shoes.slice(0, 10).map((_, index) => (
                        <div
                            key={index}
                            className={`indicator-dot ${currentIndex === index ? "active" : ""}`}
                            onClick={() => handleIndicatorClick(index)}
                        ></div>
                    ))}
                </div>
            </div>

            <button className="add-product-button">
                <Link to="/Add">Add New Product</Link>
            </button>
        </div>
    );
};

export default Shoes