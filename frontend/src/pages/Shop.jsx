import React, { useState, useEffect } from 'react';
import './Shop.css';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import vinylImage from '../assets/images/pngimg.com - vinyl_PNG65.png';
import obedientCover from '../assets/images/obedient.webp';
import earfquakeCover from '../assets/images/earfquake.webp';
import fashionKillaCover from '../assets/images/fashion killa.webp';
import teenSpiritCover from '../assets/images/smells like teen spirit.webp';
import ohWellCover from '../assets/images/oh well, oh well.jpg';

// Import videos
import obedientVideo from '../assets/videos/bladee & Ecco2k - Obedient.mp4';
import earfquakeVideo from '../assets/videos/EARFQUAKE.mp4';
import fashionKillaVideo from '../assets/videos/A$AP Rocky - Fashion Killa (Explicit - Official Video).mp4';
import teenSpiritVideo from '../assets/videos/Nirvana - Smells Like Teen Spirit (Official Music Video).mp4';
import ohWellVideo from '../assets/videos/Mayday Parade - Oh Well, Oh Well (Director\'s Cut).mp4';

// Video data - starting with bladee & ecco2k - obedient
const videos = [
    {
        id: 1,
        src: obedientVideo,
        title: 'Obedient',
        artist: 'bladee & Ecco2k',
        album: 'Red Light',
        description: 'One of the most popular songs on Bladee\'s second studio album Red Light. It features long time collaborative partner ECCO2K, who is also a part of the Drain Gang and Gravity Boys/Shield Gang (GTBSG) collective.\n\nThis song is followed by the second and last of their collaborations on this project, (For You on Red Light, 2018)\n\nIn essence, "Obedient" showcases Bladee\'s unique ability to blend electronic textures with deeply personal, fragmented lyrics about inner turmoil, characteristic of Drain',
        backgroundColor: '#1a0f1a',
        albumCover: obedientCover
    },
    {
        id: 2,
        src: earfquakeVideo,
        title: 'EARFQUAKE',
        artist: 'Tyler, The Creator',
        album: 'IGOR',
        description: '"EARFQUAKE" is a collaboration between Tyler, The Creator and Playboi Carti. In the song, Tyler sings about a lover he depends on, who he knows he hasn\'t treated the best, but needs. This is done over beautiful, cheery piano chords and heavy, distorted drums, mixing styles from his last two albums, Cherry Bomb and Flower Boy.\n\nIn an interview with Rick Rubin on his podcast Broken Record, Tyler explains that his inspiration for the title came from there being an actual earthquake when he was writing the song. Then he decided to change the "th" to an "f."\n\nDuring Tyler\'s concert hosted by Apple Music with IGOR presentation, Tyler said the song is from 2017, and he wrote it for Justin Bieber, but "he didn\'t take it." It was also offered to Rihanna who also declined.',
        backgroundColor: '#2d1b2e',
        albumCover: earfquakeCover
    },
    {
        id: 3,
        src: fashionKillaVideo,
        title: 'Fashion Killa',
        artist: 'A$AP Rocky',
        album: 'Long.Live.Asap',
        description: 'With countless references to style and fashion, this track illustrates that Rocky\'s not only on top of the fashion game, but also paints a picture of how he wants his perfect girl to dress – and more importantly, in what brands.\n\nThe music video for the song premiered on BET\'s 106 & Park on September 23, 2013. Barbadian singer Rihanna is featured throughout the video, while Rocky\'s fellow ASAP Mob member ASAP Ferg also makes a cameo appearance.[9] It was the first music video shot by Virgil Abloh.',
        backgroundColor: '#1a1a1f',
        albumCover: fashionKillaCover
    },
    {
        id: 4,
        src: teenSpiritVideo,
        title: 'Smells Like Teen Spirit',
        artist: 'Nirvana',
        album: 'Nevermind',
        description: 'Considered by many to be the ultimate grunge anthem, "Smells Like Teen Spirit" was the lead single for Nirvana\'s second studio album and major label debut, September 1991\'s Nevermind. The song\'s success and omnipresence in the early \'90s brought the band unrivaled popularity. Eventually, Kurt Cobain grew tired of it and removed it from their live set as often as possible.\n\nRock history recalls Kathleen Hanna from Bikini Kill scrawling the phrase "Kurt Smells Like Teen Spirit" in spray paint on a wall, from which Kurt took the title. Some say Kurt took it as a call for a revolution, in reference to the Bikini Kill-led riot grrl movement; but according to producer Butch Vig, Kurt just thought the phrase "was stupid," and it didn\'t really mean anything at all. However, it was later revealed that Hanna was referring to the brand of deodorant worn by Kurt\'s then-girlfriend and Hanna\'s then-bandmate Tobi Vail.\n\nIn a 1994 interview with Rolling Stone, Cobain said:\n\nI was trying to write the ultimate pop song. I was basically trying to rip off the Pixies. I have to admit it. When I heard [them] for the first time, I connected with that band so heavily I should have been in that band—or at least in a Pixies cover band. We used their sense of dynamics, being soft and quiet and then loud and hard.\n\nIt was one of the last tracks written and recorded for the album, and the final version is comprised of the second take out of just three takes, according to Montage of Heck and other sources.\n\n"Smells Like Teen Spirit" was voted #9 on Rolling Stone\'s list of the 500 Greatest Songs of All Time.',
        backgroundColor: '#0d0d0d',
        albumCover: teenSpiritCover
    },
    {
        id: 5,
        src: ohWellVideo,
        title: 'Oh Well, Oh Well',
        artist: 'Mayday Parade',
        album: 'Mayday Parade (Deluxe Edition)',
        description: 'The lead single off the band\'s self-titled album tells the story of someone going through a breakup and being unable to cope with it. "Oh Well, Oh Well" shows how this person has a hard time with the idea of being separate from his now ex-partner but at the end, he\'s able to go on accepting the fact that they can be friends.\n\nCapturing the turmoil of a difficult breakup, showing a struggle to accept moving on while eventually finding peace in remaining friends, with lyrics full of heartbreak, longing, and poignant imagery like "changing colors while I sleep," making it a fan favorite for its relatable emotion and catchy, dual-vocal sound',
        backgroundColor: '#1f1a1a',
        albumCover: ohWellCover
    }
];

const Shop = () => {
    const { user, isAuthenticated } = useAuth();
    const { refreshCart } = useCart();
    const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
    const [slideDirection, setSlideDirection] = useState('right');
    const [isVideoLoading, setIsVideoLoading] = useState(true);
    const [volume, setVolume] = useState(1);
    const [isMuted, setIsMuted] = useState(true); // Start muted for autoplay to work
    const [isPlaying, setIsPlaying] = useState(true);
    const [addingToCart, setAddingToCart] = useState(false);
    const videoRef = React.useRef(null);

    useEffect(() => {
        // Prevent body scrolling
        document.body.style.overflow = 'hidden';
        
        return () => {
            // Restore body scrolling when component unmounts
            document.body.style.overflow = 'unset';
        };
    }, []);

    useEffect(() => {
        // Reset loading state when video changes
        setIsVideoLoading(true);
        setIsPlaying(true); // Auto-play new video
    }, [currentVideoIndex]);

    useEffect(() => {
        // Update volume and mute when they change, without reloading
        if (videoRef.current) {
            videoRef.current.volume = volume;
            videoRef.current.muted = isMuted;
        }
    }, [volume, isMuted]);

    const handlePreviousVideo = () => {
        setSlideDirection('left');
        setCurrentVideoIndex((prev) => (prev === 0 ? videos.length - 1 : prev - 1));
    };

    const handleNextVideo = () => {
        setSlideDirection('right');
        setCurrentVideoIndex((prev) => (prev === videos.length - 1 ? 0 : prev + 1));
    };

    const handleVideoLoaded = async () => {
        setIsVideoLoading(false);
        if (videoRef.current) {
            videoRef.current.volume = volume;
            videoRef.current.muted = isMuted;
            // Auto-play when loaded (muted videos can autoplay)
            try {
                await videoRef.current.play();
                setIsPlaying(true);
            } catch (error) {
                // If autoplay fails, video will start paused
                setIsPlaying(false);
            }
        }
    };

    const handleVideoClick = async () => {
        if (videoRef.current) {
            try {
                if (isPlaying) {
                    videoRef.current.pause();
                    setIsPlaying(false);
                } else {
                    await videoRef.current.play();
                    setIsPlaying(true);
                }
            } catch (error) {
                console.error('Error playing video:', error);
                // If play fails, try to play anyway (user interaction should allow it)
                setIsPlaying(false);
            }
        }
    };

    const handleVolumeChange = (e) => {
        const newVolume = parseFloat(e.target.value);
        setVolume(newVolume);
        if (videoRef.current) {
            videoRef.current.volume = newVolume;
            if (newVolume > 0) {
                setIsMuted(false);
                videoRef.current.muted = false;
            }
        }
    };

    const handleMuteToggle = () => {
        const newMutedState = !isMuted;
        setIsMuted(newMutedState);
        if (videoRef.current) {
            videoRef.current.muted = newMutedState;
        }
    };

    const handleAddToCart = async () => {
        if (!isAuthenticated()) {
            alert('Please login to add items to cart');
            return;
        }

        setAddingToCart(true);
        try {
            // First, get all albums to find the one matching the current video's album
            const albumsResponse = await fetch('http://localhost:8800/albums');
            const albums = await albumsResponse.json();
            
            // Normalize strings for comparison (remove spaces, dots, convert to lowercase)
            const normalizeString = (str) => {
                return str.toLowerCase().replace(/[\s\.]/g, '');
            };
            
            const normalizedVideoAlbum = normalizeString(currentVideo.album);
            
            // Find album by matching the album name (normalized)
            const matchingAlbum = albums.find(album => {
                const normalizedAlbumName = normalizeString(album.prod_name);
                return normalizedAlbumName === normalizedVideoAlbum || 
                       normalizedAlbumName.includes(normalizedVideoAlbum) ||
                       normalizedVideoAlbum.includes(normalizedAlbumName);
            });

            if (!matchingAlbum) {
                alert(`Album "${currentVideo.album}" not found in the store. Please add it first.`);
                return;
            }

            // Check stock availability before adding to cart
            if (matchingAlbum.stock <= 0) {
                alert(`Sorry, "${matchingAlbum.prod_name}" is currently out of stock.`);
                return;
            }

            // Check if item is already in cart and if adding more would exceed stock
            const cartResponse = await fetch(`http://localhost:8800/cart?userId=${user.id}`);
            if (cartResponse.ok) {
                const cartItems = await cartResponse.json();
                const existingCartItem = cartItems.find(item => item.album_id === matchingAlbum.id);
                
                if (existingCartItem) {
                    const totalQuantity = existingCartItem.quantity + 1;
                    if (totalQuantity > matchingAlbum.stock) {
                        alert(`You already have ${existingCartItem.quantity} of "${matchingAlbum.prod_name}" in your cart. Only ${matchingAlbum.stock} available in stock.`);
                        return;
                    }
                }
            }

            // Add to cart
            const response = await fetch('http://localhost:8800/cart/add', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    userId: user.id,
                    albumId: matchingAlbum.id,
                    quantity: 1
                })
            });

            const data = await response.json();
            
            if (response.ok) {
                alert(`Added "${matchingAlbum.prod_name}" to cart!`);
                refreshCart(); // Refresh cart to update count
            } else {
                // Handle stock-related errors from backend
                if (response.status === 400 && data.message) {
                    alert(data.message);
                } else {
                    alert(data.message || 'Failed to add item to cart');
                }
            }
        } catch (error) {
            console.error('Error adding to cart:', error);
            alert('Failed to add item to cart');
        } finally {
            setAddingToCart(false);
        }
    };

    const currentVideo = videos[currentVideoIndex];

    return (
        <div className="shop-container">
            {/* Section 1: Discover Musique */}
            <section 
                className="shop-section section-1"
                style={{ 
                    backgroundColor: currentVideo.backgroundColor,
                    transition: 'background-color 0.5s ease'
                }}
            >
                <button 
                    className="add-to-cart-btn"
                    onClick={handleAddToCart}
                    disabled={addingToCart}
                >
                    {addingToCart ? 'Adding...' : 'Add to Cart'}
                </button>
                <div className="album-cover-container">
                    <img 
                        src={currentVideo.albumCover} 
                        alt={`${currentVideo.title} album cover`}
                        className="album-cover"
                    />
                </div>
                <button 
                    className="video-nav-btn prev-btn"
                    onClick={handlePreviousVideo}
                    aria-label="Previous video"
                >
                    ‹
                </button>
                <div className="discover-container">
                    <h1 className="discover-title">DISCOVER MUSIQUE</h1>
                    <div className={`discover-content slide-${slideDirection}`}>
                        <div className="video-section">
                            <div className="video-wrapper">
                                {isVideoLoading && (
                                    <div className="video-loading">
                                        <img 
                                            src={vinylImage} 
                                            alt="Loading" 
                                            className="spinning-vinyl"
                                        />
                                    </div>
                                )}
                                <div className="video-controls-overlay">
                                    <div className="volume-control">
                                        <button 
                                            className="mute-button"
                                            onClick={handleMuteToggle}
                                            aria-label={isMuted ? "Unmute" : "Mute"}
                                        >
                                            {isMuted ? '🔇' : '🔊'}
                                        </button>
                                        <input
                                            type="range"
                                            min="0"
                                            max="1"
                                            step="0.01"
                                            value={isMuted ? 0 : volume}
                                            onChange={handleVolumeChange}
                                            className="volume-slider"
                                            aria-label="Volume"
                                        />
                                    </div>
                                </div>
                                <video
                                    key={currentVideo.id}
                                    ref={videoRef}
                                    src={currentVideo.src}
                                    className="music-video"
                                    autoPlay
                                    muted={isMuted}
                                    playsInline
                                    onClick={handleVideoClick}
                                    onLoadedData={handleVideoLoaded}
                                    onCanPlay={handleVideoLoaded}
                                    onPlay={() => setIsPlaying(true)}
                                    onPause={() => setIsPlaying(false)}
                                />
                            </div>
                        </div>
                        <div className="song-info-section">
                            <h2 className="song-title">{currentVideo.title}</h2>
                            <p className="song-artist">{currentVideo.artist}</p>
                            <p className="song-description">{currentVideo.description}</p>
                        </div>
                    </div>
                </div>
                <button 
                    className="video-nav-btn next-btn"
                    onClick={handleNextVideo}
                    aria-label="Next video"
                >
                    ›
                </button>
            </section>

            {/* Section 2: Placeholder */}
            <section className="shop-section section-2">
                <div className="section-content">
                    <h2>Section 2</h2>
                    <p>Content coming soon...</p>
                </div>
            </section>

            {/* Section 3: Placeholder */}
            <section className="shop-section section-3">
                <div className="section-content">
                    <h2>Section 3</h2>
                    <p>Content coming soon...</p>
                </div>
            </section>
        </div>
    );
};

export default Shop;
