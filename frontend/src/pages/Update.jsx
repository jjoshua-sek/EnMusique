import React from 'react'
import {useState, useEffect} from 'react'
import axios from 'axios';
import {useNavigate, useLocation} from 'react-router-dom';

const Update = ()=>{   
    const [shoe, setShoe]= useState({
        prod_name:"",
        prod_description:"",
        image:"",
        price:null
    });

    const navigate = useNavigate()
    const location = useLocation()

    const shoeId = location.pathname.split("/")[2]

    useEffect(() => {
        const fetchShoe = async () => {
            try {
                const res = await axios.get(`http://localhost:8800/Shoes/${shoeId}`);
                setShoe(res.data[0]);
            } catch (err) {
                console.log(err);
            }
        };
        fetchShoe();
    }, [shoeId]);

    const handleChange=(e)=>{
        setShoe((prev) => ({
          ...prev,
          [e.target.name]:
            e.target.type === "number" ? Number(e.target.value) : e.target.value,
        }));
    };

    const handleClick=async e=>{
        e.preventDefault()
        try{
            await axios.put(`http://localhost:8800/Shoes/${shoeId}`, shoe)
            navigate("/")
        }catch(err){
            console.log(err)
        }
    }

    return(
        <div className='form'>
            <h1> Update Item</h1>
            <input type ="text" placeholder='name' onChange={handleChange} name = "prod_name" value={shoe.prod_name}></input>
            <input type ="text" placeholder='description' onChange={handleChange} name = "prod_description" value={shoe.prod_description}></input>
            <input type ="text" placeholder='image' onChange={handleChange} name = "image" value={shoe.image}></input>
            <input type ="number" placeholder='price' onChange={handleChange} name = "price" value={shoe.price}></input>
        <button type="button" onClick={handleClick}>Update</button>
    </div>
    )
}

export default Update