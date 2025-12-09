import React from 'react';
import './background.css';
import images from '../images';

const Background = () => {
  const allImages = [...images, ...images];

  return (
    <div className="background-container">
      <div className="scrolling-images">
        {allImages.map((image, index) => (
          <img key={index} src={`/albums/${image}`} alt={`album cover ${index}`} />
        ))}
      </div>
    </div>
  );
};

export default Background;
