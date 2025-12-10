import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import guitarImg from '../assets/images/electric_guitar_PNG41.png';
import './background.css';
import { useNavigate } from 'react-router-dom';

const Background = () => {
  const [albums, setAlbums] = useState([]);
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const navigate = useNavigate();


  useEffect(() => {
    const fetchAlbums = async () => {
      try {
        const response = await axios.get("http://localhost:8800/albums");
        const normalized = response.data
          .filter((album) => !!album.image)
          .map((album) => ({
            ...album,
            imageUrl: `http://localhost:8800/albumCovers/${album.image}`,
          }));
        setAlbums(normalized);
      } catch (error) {
        console.error("Failed to load album images", error);
        setAlbums([]);
      }
    };

    fetchAlbums();
  }, []);

  const scrollingAlbums = useMemo(
    () => (albums.length ? [...albums, ...albums] : []),
    [albums]
  );

  const songList = useMemo(() => {
    if (!selectedAlbum) return [];
    const { songs } = selectedAlbum;
    if (Array.isArray(songs)) {
      return songs.map((s) => String(s).trim()).filter(Boolean);
    }
    if (typeof songs === "string") {
      return songs
        .split(',')
        .map((song) => song.trim())
        .filter(Boolean);
    }
    if (songs == null) return [];
    // fallback for unexpected shapes (e.g., numbers/objects)
    return [String(songs)].filter(Boolean);
  }, [selectedAlbum]);

  return (
    <div className="background-container">
      <div className={`scrolling-images${selectedAlbum ? " paused" : ""}`}>
        {scrollingAlbums.map((album, index) => (
          <button
            key={`${album.id}-${index}`}
            className="scrolling-image-button"
            onClick={() => setSelectedAlbum(album)}
            aria-label={`View album ${album.prod_name || 'cover'}`}
          >
            <span className="stock-badge">
              {album.stock != null ? `Stock: ${album.stock}` : "Stock: N/A"}
            </span>
            <img src={album.imageUrl} alt={album.prod_name || `album cover ${index}`} />
          </button>
        ))}
      </div>

      <div className="shop-now-container">
        <div className="scrolling-text">NEVER TOO <br />MUCH FOR <br />MUSIQUE</div>
        <button className="shop-now-button" onClick={() => navigate('/shop')}>Shop Now</button>
      </div>

      <div className="guitar-hero">
        <img
          src={guitarImg}
          alt="Electric guitar"
        />
      </div>

      {selectedAlbum && (
        <div className="background-overlay" onClick={() => setSelectedAlbum(null)} aria-label="Close album details overlay" />
      )}

      {selectedAlbum && (
        <div className="album-panel">
          <button
            className="panel-close"
            aria-label="Close album details"
            onClick={() => setSelectedAlbum(null)}
          >
            ×
          </button>
          <div className="panel-left">
            <img
              className="panel-cover"
              src={selectedAlbum.imageUrl}
              alt={selectedAlbum.prod_name || "album cover"}
            />
            <div className="album-meta">
              <h3>{selectedAlbum.prod_name || "Unknown Album"}</h3>
              <p>{selectedAlbum.prod_description || "No description available."}</p>
            </div>
          </div>

          <div className="panel-right">
            <h4>Tracks</h4>
            {songList.length ? (
              <ul className="song-list">
                {songList.map((song, idx) => (
                  <li key={idx}>{song}</li>
                ))}
              </ul>
            ) : (
              <p className="empty-songs">No track list provided.</p>
            )}
            <div className="panel-actions">
              <button 
                className="buy-button"
                onClick={() => {
                  navigate(`/shop?albumId=${selectedAlbum.id}`);
                }}
              >
                Buy Vinyl?
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Background;
