import React, { useState, useEffect } from 'react';
import './Shop.css';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useAlert } from '../context/AlertContext';
import { useSearchParams, useNavigate } from 'react-router-dom';
import vinylImage from '../assets/images/pngimg.com - vinyl_PNG65.png';
import vinylBackground from '../assets/images/vinyl.png';
import obedientCover from '../assets/images/obedient.webp';
import earfquakeCover from '../assets/images/earfquake.webp';
import fashionKillaCover from '../assets/images/fashion killa.webp';
import teenSpiritCover from '../assets/images/smells like teen spirit.webp';
import ohWellCover from '../assets/images/oh well, oh well.jpg';
import guitarImage from '../assets/images/eguitarshop.png';
import pianoImage from '../assets/images/piano.png';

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
        albumCover: obedientCover,
        gradientColors: ['#4a1a4a', '#6b2d6b', '#8a4a8a'] // Purple gradients
    },
    {
        id: 2,
        src: earfquakeVideo,
        title: 'EARFQUAKE',
        artist: 'Tyler, The Creator',
        album: 'IGOR',
        description: '"EARFQUAKE" is a collaboration between Tyler, The Creator and Playboi Carti. In the song, Tyler sings about a lover he depends on, who he knows he hasn\'t treated the best, but needs. This is done over beautiful, cheery piano chords and heavy, distorted drums, mixing styles from his last two albums, Cherry Bomb and Flower Boy.\n\nIn an interview with Rick Rubin on his podcast Broken Record, Tyler explains that his inspiration for the title came from there being an actual earthquake when he was writing the song. Then he decided to change the "th" to an "f."\n\nDuring Tyler\'s concert hosted by Apple Music with IGOR presentation, Tyler said the song is from 2017, and he wrote it for Justin Bieber, but "he didn\'t take it." It was also offered to Rihanna who also declined.',
        backgroundColor: '#2d1b2e',
        albumCover: earfquakeCover,
        gradientColors: ['#5a2d5a', '#7a4a7a', '#9a6a9a'] // Purple-pink gradients
    },
    {
        id: 3,
        src: fashionKillaVideo,
        title: 'Fashion Killa',
        artist: 'A$AP Rocky',
        album: 'Long.Live.Asap',
        description: 'With countless references to style and fashion, this track illustrates that Rocky\'s not only on top of the fashion game, but also paints a picture of how he wants his perfect girl to dress – and more importantly, in what brands.\n\nThe music video for the song premiered on BET\'s 106 & Park on September 23, 2013. Barbadian singer Rihanna is featured throughout the video, while Rocky\'s fellow ASAP Mob member ASAP Ferg also makes a cameo appearance.[9] It was the first music video shot by Virgil Abloh.',
        backgroundColor: '#1a1a1f',
        albumCover: fashionKillaCover,
        gradientColors: ['#2a2a3f', '#3a3a5f', '#4a4a7f'] // Blue-purple gradients
    },
    {
        id: 4,
        src: teenSpiritVideo,
        title: 'Smells Like Teen Spirit',
        artist: 'Nirvana',
        album: 'Nevermind',
        description: 'Considered by many to be the ultimate grunge anthem, "Smells Like Teen Spirit" was the lead single for Nirvana\'s second studio album and major label debut, September 1991\'s Nevermind. The song\'s success and omnipresence in the early \'90s brought the band unrivaled popularity. Eventually, Kurt Cobain grew tired of it and removed it from their live set as often as possible.\n\nRock history recalls Kathleen Hanna from Bikini Kill scrawling the phrase "Kurt Smells Like Teen Spirit" in spray paint on a wall, from which Kurt took the title. Some say Kurt took it as a call for a revolution, in reference to the Bikini Kill-led riot grrl movement; but according to producer Butch Vig, Kurt just thought the phrase "was stupid," and it didn\'t really mean anything at all. However, it was later revealed that Hanna was referring to the brand of deodorant worn by Kurt\'s then-girlfriend and Hanna\'s then-bandmate Tobi Vail.\n\nIn a 1994 interview with Rolling Stone, Cobain said:\n\nI was trying to write the ultimate pop song. I was basically trying to rip off the Pixies. I have to admit it. When I heard [them] for the first time, I connected with that band so heavily I should have been in that band—or at least in a Pixies cover band. We used their sense of dynamics, being soft and quiet and then loud and hard.\n\nIt was one of the last tracks written and recorded for the album, and the final version is comprised of the second take out of just three takes, according to Montage of Heck and other sources.\n\n"Smells Like Teen Spirit" was voted #9 on Rolling Stone\'s list of the 500 Greatest Songs of All Time.',
        backgroundColor: '#0d0d0d',
        albumCover: teenSpiritCover,
        gradientColors: ['#1a1a2a', '#2a2a3a', '#3a3a4a'] // Dark gray-blue gradients
    },
    {
        id: 5,
        src: ohWellVideo,
        title: 'Oh Well, Oh Well',
        artist: 'Mayday Parade',
        album: 'Mayday Parade (Deluxe Edition)',
        description: 'The lead single off the band\'s self-titled album tells the story of someone going through a breakup and being unable to cope with it. "Oh Well, Oh Well" shows how this person has a hard time with the idea of being separate from his now ex-partner but at the end, he\'s able to go on accepting the fact that they can be friends.\n\nCapturing the turmoil of a difficult breakup, showing a struggle to accept moving on while eventually finding peace in remaining friends, with lyrics full of heartbreak, longing, and poignant imagery like "changing colors while I sleep," making it a fan favorite for its relatable emotion and catchy, dual-vocal sound',
        backgroundColor: '#1f1a1a',
        albumCover: ohWellCover,
        gradientColors: ['#3a2a2a', '#5a3a3a', '#7a4a4a'] // Red-brown gradients
    }
];

const Shop = () => {
    const { user, isAuthenticated } = useAuth();
    const { refreshCart } = useCart();
    const { showAlert } = useAlert();
    const navigate = useNavigate();
    const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
    const [slideDirection, setSlideDirection] = useState('right');
    const [isVideoLoading, setIsVideoLoading] = useState(true);
    const [volume, setVolume] = useState(1);
    const [isMuted, setIsMuted] = useState(true); // Start muted for autoplay to work
    const [isPlaying, setIsPlaying] = useState(true);
    const [addingToCart, setAddingToCart] = useState(false);
    const videoRef = React.useRef(null);
    const section1Ref = React.useRef(null);
    const wasPlayingBeforeScroll = React.useRef(false);
    const [albums, setAlbums] = useState([]);
    const [selectedGenre, setSelectedGenre] = useState('all');
    const [loadingAlbums, setLoadingAlbums] = useState(true);
    const albumsGridRef = React.useRef(null);
    const [isDragging, setIsDragging] = useState(false);
    const [startX, setStartX] = useState(0);
    const [scrollLeft, setScrollLeft] = useState(0);
    const [searchParams, setSearchParams] = useSearchParams();
    const [searchQuery, setSearchQuery] = useState('');
    const [searchType, setSearchType] = useState(null); // 'album' or 'instrument' or null
    const [searchItemId, setSearchItemId] = useState(null); // For specific instrument/album
    const [showNoResultsPopup, setShowNoResultsPopup] = useState(false);
    const section2Ref = React.useRef(null);
    const section3Ref = React.useRef(null);
    const [guitarRevealed, setGuitarRevealed] = useState(false);
    const [pianoRevealed, setPianoRevealed] = useState(false);
    const [selectedInstrumentType, setSelectedInstrumentType] = useState(null); // 'guitar' or 'piano'
    const [instruments, setInstruments] = useState([]);
    const [loadingInstruments, setLoadingInstruments] = useState(false);
    const [selectedInstrument, setSelectedInstrument] = useState(null);
    const [instrumentQuantities, setInstrumentQuantities] = useState({});
    const [imageZoom, setImageZoom] = useState({ show: false, x: 0, y: 0, previewX: 0, previewY: 0 });
    const [currentInstrumentPage, setCurrentInstrumentPage] = useState(1);
    const [minPrice, setMinPrice] = useState('');
    const [maxPrice, setMaxPrice] = useState('');

    useEffect(() => {
        // Prevent body scrolling
        document.body.style.overflow = 'hidden';
        
        return () => {
            // Restore body scrolling when component unmounts
            document.body.style.overflow = 'unset';
        };
    }, []);

    // Fetch albums for section 2
    useEffect(() => {
        const fetchAlbums = async () => {
            try {
                setLoadingAlbums(true);
                const response = await fetch('http://localhost:8800/albums');
                const data = await response.json();
                setAlbums(data.filter(album => album.image)); // Only albums with images
            } catch (error) {
                console.error('Error fetching albums:', error);
                setAlbums([]);
            } finally {
                setLoadingAlbums(false);
            }
        };
        fetchAlbums();
    }, []);

    // Fetch instruments when instrument type is selected
    useEffect(() => {
        const fetchInstruments = async () => {
            if (!selectedInstrumentType) {
                setInstruments([]);
                return;
            }
            try {
                setLoadingInstruments(true);
                const response = await fetch(`http://localhost:8800/instruments?type=${selectedInstrumentType}`);
                const data = await response.json();
                setInstruments(data);
                // Initialize quantities
                const initialQuantities = {};
                data.forEach(instrument => {
                    initialQuantities[instrument.id] = 1;
                });
                setInstrumentQuantities(initialQuantities);
            } catch (error) {
                console.error('Error fetching instruments:', error);
                setInstruments([]);
            } finally {
                setLoadingInstruments(false);
            }
        };
        fetchInstruments();
    }, [selectedInstrumentType]);

    // Handle navigation to specific album from home page
    useEffect(() => {
        const albumId = searchParams.get('albumId');
        if (albumId && albums.length > 0 && section2Ref.current) {
            // Wait a bit for the DOM to render
            setTimeout(() => {
                // Scroll to section 2
                section2Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                
                // Find and scroll to the specific album card
                setTimeout(() => {
                    const albumCard = document.querySelector(`[data-album-id="${albumId}"]`);
                    if (albumCard && albumsGridRef.current) {
                        // Scroll the grid to show the album
                        albumCard.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
                        
                        // Highlight the album card briefly
                        albumCard.classList.add('album-card-highlight');
                        setTimeout(() => {
                            albumCard.classList.remove('album-card-highlight');
                        }, 2000);
                    }
                }, 500);
            }, 100);
            
            // Clear the URL parameter
            setSearchParams({});
        }
    }, [albums, searchParams, setSearchParams]);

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

    // Auto-pause video when not on section 1
    useEffect(() => {
        if (!section1Ref.current || !videoRef.current) return;

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        // Section 1 is visible - resume video if it was playing before
                        if (wasPlayingBeforeScroll.current && videoRef.current) {
                            videoRef.current.play().catch((error) => {
                                console.error('Error resuming video:', error);
                            });
                            setIsPlaying(true);
                        }
                    } else {
                        // Section 1 is not visible - pause video
                        if (videoRef.current && !videoRef.current.paused) {
                            wasPlayingBeforeScroll.current = true;
                            videoRef.current.pause();
                            setIsPlaying(false);
                        } else {
                            wasPlayingBeforeScroll.current = false;
                        }
                    }
                });
            },
            {
                threshold: 0.5 // Trigger when at least 50% of section 1 is visible
            }
        );

        observer.observe(section1Ref.current);

        return () => {
            if (section1Ref.current) {
                observer.unobserve(section1Ref.current);
            }
        };
    }, []);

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
            navigate('/login');
            return;
        }

        setAddingToCart(true);
        try {
            // First, get all albums to find the one matching the current video's album
            const albumsResponse = await fetch('http://localhost:8800/albums');
            const albums = await albumsResponse.json();
            
            // Normalize strings for comparison (remove spaces, dots, convert to lowercase)
            const normalizeString = (str) => {
                return str.toLowerCase().replace(/[\s.]/g, '');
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
                showAlert(`Album "${currentVideo.album}" not found in the store. Please add it first.`);
                return;
            }

            // Check stock availability before adding to cart
            if (matchingAlbum.stock <= 0) {
                showAlert(`Sorry, "${matchingAlbum.prod_name}" is currently out of stock.`);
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
                        const availableToAdd = matchingAlbum.stock - existingCartItem.quantity;
                        if (availableToAdd <= 0) {
                            showAlert(`You already have ${existingCartItem.quantity} of "${matchingAlbum.prod_name}" in your cart. Only ${matchingAlbum.stock} available in stock.`);
                        } else {
                            showAlert(`You already have ${existingCartItem.quantity} of "${matchingAlbum.prod_name}" in your cart. You can only add ${availableToAdd} more (${matchingAlbum.stock} total available).`);
                        }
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
                showAlert(`Added "${matchingAlbum.prod_name}" to cart!`);
                refreshCart(); // Refresh cart to update count
            } else {
                // Handle stock-related errors from backend
                if (response.status === 400 && data.message) {
                    showAlert(data.message);
                } else if (response.status === 400 && data.availableStock !== undefined) {
                    showAlert(`Insufficient stock. ${data.message || `Only ${data.availableStock} available in stock.`}`);
                } else {
                    showAlert(data.message || 'Failed to add item to cart');
                }
            }
        } catch (error) {
            console.error('Error adding to cart:', error);
            showAlert('Failed to add item to cart');
        } finally {
            setAddingToCart(false);
        }
    };

    const currentVideo = videos[currentVideoIndex];

    // Extract unique genres from albums
    const allGenres = React.useMemo(() => {
        const genreSet = new Set();
        albums.forEach(album => {
            if (album.genre) {
                // Split comma-separated genres and add each one
                const genres = album.genre.split(',').map(g => g.trim()).filter(Boolean);
                genres.forEach(genre => genreSet.add(genre));
            }
        });
        return Array.from(genreSet).sort();
    }, [albums]);

    // Filter albums by selected genre and search query
    const filteredAlbums = React.useMemo(() => {
        let filtered = albums;

        // Apply genre filter
        if (selectedGenre !== 'all') {
            filtered = filtered.filter(album => {
                if (!album.genre) return false;
                const albumGenres = album.genre.split(',').map(g => g.trim());
                return albumGenres.includes(selectedGenre);
            });
        }

        // Apply search query filter - only if search type is 'album' or null (general search)
        if (searchQuery.trim().length > 0 && (searchType === 'album' || searchType === null)) {
            const query = searchQuery.toLowerCase().trim();
            filtered = filtered.filter(album => {
                const nameMatch = album.prod_name?.toLowerCase().includes(query);
                const genreMatch = album.genre?.toLowerCase().includes(query);
                const descMatch = album.prod_description?.toLowerCase().includes(query);
                return nameMatch || genreMatch || descMatch;
            });
        }

        return filtered;
    }, [albums, selectedGenre, searchQuery, searchType]);

    // Drag scrolling handlers
    const dragStartPos = React.useRef({ x: 0, y: 0 });
    const hasDragged = React.useRef(false);

    const handleMouseDown = (e) => {
        if (!albumsGridRef.current) return;
        hasDragged.current = false;
        dragStartPos.current = { x: e.pageX, y: e.pageY };
        setStartX(e.pageX - albumsGridRef.current.offsetLeft);
        setScrollLeft(albumsGridRef.current.scrollLeft);
        setIsDragging(true);
        albumsGridRef.current.style.cursor = 'grabbing';
        albumsGridRef.current.style.userSelect = 'none';
    };

    const handleMouseLeave = () => {
        setIsDragging(false);
        hasDragged.current = false;
        if (albumsGridRef.current) {
            albumsGridRef.current.style.cursor = 'grab';
            albumsGridRef.current.style.userSelect = 'auto';
        }
    };

    const handleMouseUp = (e) => {
        setIsDragging(false);
        if (albumsGridRef.current) {
            albumsGridRef.current.style.cursor = 'grab';
            albumsGridRef.current.style.userSelect = 'auto';
        }
        // Reset after a short delay to allow click event
        setTimeout(() => {
            hasDragged.current = false;
        }, 100);
    };

    const handleMouseMove = (e) => {
        if (!isDragging || !albumsGridRef.current) return;
        const deltaX = Math.abs(e.pageX - dragStartPos.current.x);
        const deltaY = Math.abs(e.pageY - dragStartPos.current.y);
        
        // Only consider it dragging if moved more than 5px
        if (deltaX > 5 || deltaY > 5) {
            hasDragged.current = true;
            e.preventDefault();
            const x = e.pageX - albumsGridRef.current.offsetLeft;
            const walk = (x - startX) * 2; // Scroll speed multiplier
            albumsGridRef.current.scrollLeft = scrollLeft - walk;
        }
    };

    // Handle instrument type selection
    const handleInstrumentTypeClick = (type) => {
        setSelectedInstrumentType(type);
        // Clear any selected instrument when switching types
        setSelectedInstrument(null);
        // Reset to first page when switching types
        setCurrentInstrumentPage(1);
        setMinPrice('');
        setMaxPrice('');
    };

    // Helper function to scroll to a specific instrument card
    const scrollToInstrumentCard = (instrumentId) => {
        const instrumentCard = document.querySelector(`[data-instrument-id="${instrumentId}"]`);
        if (instrumentCard) {
            instrumentCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
            // Highlight the card briefly
            instrumentCard.style.transition = 'box-shadow 0.3s ease';
            instrumentCard.style.boxShadow = '0 0 20px rgba(55, 199, 44, 0.8)';
            setTimeout(() => {
                instrumentCard.style.boxShadow = '';
            }, 2000);
        }
    };

    // Filter instruments by price range and search query
    const filteredInstruments = instruments.filter(instrument => {
        // Price filter
        const price = parseFloat(instrument.price);
        const min = minPrice ? parseFloat(minPrice) : 0;
        const max = maxPrice ? parseFloat(maxPrice) : Infinity;
        const priceMatch = price >= min && price <= max;

        // Search query filter - only if search type is 'instrument' or null (general search)
        if (searchQuery.trim().length > 0 && (searchType === 'instrument' || searchType === null)) {
            const query = searchQuery.toLowerCase().trim();
            const nameMatch = instrument.name?.toLowerCase().includes(query);
            const typeMatch = instrument.type?.toLowerCase().includes(query);
            const descMatch = instrument.description?.toLowerCase().includes(query);
            const searchMatch = nameMatch || typeMatch || descMatch;
            return priceMatch && searchMatch;
        }

        return priceMatch;
    });

    // Pagination
    const instrumentsPerPage = 4;
    const totalPages = Math.ceil(filteredInstruments.length / instrumentsPerPage);
    const startIndex = (currentInstrumentPage - 1) * instrumentsPerPage;
    const endIndex = startIndex + instrumentsPerPage;
    const paginatedInstruments = filteredInstruments.slice(startIndex, endIndex);

    // Handle search query from URL
    useEffect(() => {
        const searchParam = searchParams.get('search');
        const typeParam = searchParams.get('type');
        const idParam = searchParams.get('id');
        const noResultsParam = searchParams.get('noresults');
        
        if (searchParam) {
            setSearchQuery(searchParam);
            setSearchType(typeParam); // 'album', 'instrument', or null
            setSearchItemId(idParam ? parseInt(idParam) : null);
            
            // Check if no results flag is set (only show popup if parameter is 'true', not 'false')
            if (noResultsParam === 'true') {
                setShowNoResultsPopup(true);
            } else if (noResultsParam === 'false') {
                // Popup was dismissed, don't show it
                setShowNoResultsPopup(false);
            }
            
            // If it's an instrument search, fetch the instrument to get its type
            if (typeParam === 'instrument') {
                if (idParam) {
                    // Fetch all instruments to find the one with matching ID and get its type
                    fetch(`http://localhost:8800/instruments`)
                        .then(res => res.json())
                        .then(allInstruments => {
                            const targetInstrument = allInstruments.find(inst => inst.id === parseInt(idParam));
                            if (targetInstrument && targetInstrument.type) {
                                setSelectedInstrumentType(targetInstrument.type);
                            }
                        })
                        .catch(err => console.error('Error fetching instrument:', err));
                } else {
                    // No ID, but we have a search query - try to find matching instruments
                    fetch(`http://localhost:8800/search?q=${encodeURIComponent(searchParam)}`)
                        .then(res => res.json())
                        .then(data => {
                            const firstInstrument = data.instruments && data.instruments[0];
                            if (firstInstrument && firstInstrument.type) {
                                setSelectedInstrumentType(firstInstrument.type);
                            }
                        })
                        .catch(err => console.error('Error searching instruments:', err));
                }
            }
        } else {
            // Clear search when no search param
            setSearchQuery('');
            setSearchType(null);
            setSearchItemId(null);
            setShowNoResultsPopup(false);
        }
    }, [searchParams]);

    // Handle scrolling and navigation after search state is set
    useEffect(() => {
        if (!searchQuery) return;
        
        // Check if search results include instruments
        const hasInstrumentResults = filteredInstruments.length > 0;
        const hasAlbumResults = filteredAlbums.length > 0;
        
        // Only check for no results if we have a search query
        // Don't show popup if search query is empty (meaning it was cleared)
        if (searchQuery.trim().length > 0) {
            const noResultsParam = searchParams.get('noresults');
            if (!hasInstrumentResults && !hasAlbumResults && noResultsParam !== 'false') {
                // Only show if not already dismissed (noresults param would be 'false' or removed)
                if (noResultsParam === 'true' || noResultsParam === null) {
                    setShowNoResultsPopup(true);
                }
            } else if (hasInstrumentResults || hasAlbumResults) {
                // If results are found, hide popup
                setShowNoResultsPopup(false);
            }
        } else {
            // If search query is empty, hide popup
            setShowNoResultsPopup(false);
        }
        
        // Wait for data to load, then scroll to appropriate section
        setTimeout(() => {
            if (searchType === 'instrument' || (hasInstrumentResults && searchType !== 'album')) {
                // Instruments found - prioritize section 3, select instrument type and scroll to it
                const targetInstrument = searchItemId 
                    ? filteredInstruments.find(inst => inst.id === searchItemId) || filteredInstruments[0]
                    : filteredInstruments[0];
                    
                if (targetInstrument && targetInstrument.type) {
                    // Make sure instrument type is set (in case it wasn't set yet)
                    if (selectedInstrumentType !== targetInstrument.type) {
                        setSelectedInstrumentType(targetInstrument.type);
                    }
                    // Scroll to section 3 after a delay to allow state update
                    setTimeout(() => {
                        if (section3Ref.current) {
                            section3Ref.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                        // Try to scroll to the specific instrument card after a longer delay
                        setTimeout(() => {
                            // First, make sure we're on the right page if pagination is involved
                            const instrumentIndex = filteredInstruments.findIndex(inst => inst.id === targetInstrument.id);
                            if (instrumentIndex >= 0) {
                                const targetPage = Math.floor(instrumentIndex / instrumentsPerPage) + 1;
                                if (targetPage !== currentInstrumentPage) {
                                    setCurrentInstrumentPage(targetPage);
                                    // Wait for page to update before scrolling
                                    setTimeout(() => {
                                        scrollToInstrumentCard(targetInstrument.id);
                                    }, 500);
                                } else {
                                    scrollToInstrumentCard(targetInstrument.id);
                                }
                            }
                        }, 1000);
                    }, 500); // Increased delay to allow instruments to load
                }
            } else if (searchType === 'album' || (hasAlbumResults && !hasInstrumentResults)) {
                // Only albums found - scroll to section 2
                if (section2Ref.current) {
                    section2Ref.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }
        }, 1000); // Increased delay to ensure data is loaded
    }, [searchQuery, searchType, searchItemId, filteredAlbums, filteredInstruments, currentInstrumentPage, instrumentsPerPage, selectedInstrumentType]);

    // Reset to page 1 when filters change
    useEffect(() => {
        setCurrentInstrumentPage(1);
    }, [minPrice, maxPrice, selectedInstrumentType]);

    // Handle instrument quantity change
    const handleInstrumentQuantityChange = (instrumentId, delta) => {
        // Find the instrument to check stock
        const instrument = instruments.find(inst => inst.id === instrumentId);
        if (!instrument) return;

        setInstrumentQuantities(prev => {
            const currentQty = prev[instrumentId] || 1;
            const newQty = Math.max(1, currentQty + delta);
            
            // Check if new quantity exceeds stock
            if (newQty > instrument.stock) {
                showAlert(`Only ${instrument.stock} available in stock.`);
                return prev; // Don't update if exceeds stock
            }
            
            return { ...prev, [instrumentId]: newQty };
        });
    };

    // Add instrument to cart
    const handleInstrumentAddToCart = async (instrument, quantity) => {
        if (!isAuthenticated()) {
            navigate('/login');
            return;
        }

        // Validate quantity
        if (!quantity || quantity <= 0) {
            showAlert('Please enter a valid quantity');
            return;
        }

        // Check stock availability
        if (instrument.stock <= 0) {
            showAlert(`Sorry, "${instrument.name}" is currently out of stock.`);
            return;
        }

        // Check if quantity exceeds available stock
        if (quantity > instrument.stock) {
            showAlert(`Only ${instrument.stock} available in stock. Please reduce the quantity.`);
            return;
        }

        // Check if item is already in cart and if adding more would exceed stock
        try {
            const cartResponse = await fetch(`http://localhost:8800/cart?userId=${user.id}`);
            if (cartResponse.ok) {
                const cartItems = await cartResponse.json();
                const existingCartItem = cartItems.find(item => item.instrument_id === instrument.id);
                
                if (existingCartItem) {
                    const totalQuantity = existingCartItem.quantity + quantity;
                    if (totalQuantity > instrument.stock) {
                        const availableToAdd = instrument.stock - existingCartItem.quantity;
                        if (availableToAdd <= 0) {
                            showAlert(`You already have ${existingCartItem.quantity} of "${instrument.name}" in your cart. Only ${instrument.stock} available in stock.`);
                        } else {
                            showAlert(`You already have ${existingCartItem.quantity} of "${instrument.name}" in your cart. You can only add ${availableToAdd} more (${instrument.stock} total available).`);
                        }
                        return;
                    }
                } else {
                    // Even if not in cart, double-check quantity doesn't exceed stock
                    if (quantity > instrument.stock) {
                        showAlert(`Only ${instrument.stock} available in stock. Please reduce the quantity.`);
                        return;
                    }
                }
            }

            // Add to cart
            const response = await fetch('http://localhost:8800/cart/add-instrument', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    userId: user.id,
                    instrumentId: instrument.id,
                    quantity: quantity
                })
            });

            const data = await response.json();
            
            if (response.ok) {
                showAlert(`Added ${quantity} "${instrument.name}" to cart!`);
                refreshCart();
            } else {
                // Handle backend validation errors
                if (response.status === 400 && data.message) {
                    showAlert(data.message);
                } else if (response.status === 400 && data.availableStock !== undefined) {
                    showAlert(`Insufficient stock. ${data.message || `Only ${data.availableStock} available in stock.`}`);
                } else {
                    showAlert(data.message || 'Failed to add item to cart');
                }
            }
        } catch (error) {
            console.error('Error adding instrument to cart:', error);
            showAlert('Failed to add item to cart. Please try again.');
        }
    };

    // Add album to cart handler
    const handleAlbumAddToCart = async (album) => {
        if (!isAuthenticated()) {
            navigate('/login');
            return;
        }

        // Check stock availability
        if (album.stock <= 0) {
            showAlert(`Sorry, "${album.prod_name}" is currently out of stock.`);
            return;
        }

        // Check if item is already in cart and if adding more would exceed stock
        try {
            const cartResponse = await fetch(`http://localhost:8800/cart?userId=${user.id}`);
            if (cartResponse.ok) {
                const cartItems = await cartResponse.json();
                const existingCartItem = cartItems.find(item => item.album_id === album.id);
                
                if (existingCartItem) {
                    const totalQuantity = existingCartItem.quantity + 1;
                    if (totalQuantity > album.stock) {
                        const availableToAdd = album.stock - existingCartItem.quantity;
                        if (availableToAdd <= 0) {
                            showAlert(`You already have ${existingCartItem.quantity} of "${album.prod_name}" in your cart. Only ${album.stock} available in stock.`);
                        } else {
                            showAlert(`You already have ${existingCartItem.quantity} of "${album.prod_name}" in your cart. You can only add ${availableToAdd} more (${album.stock} total available).`);
                        }
                        return;
                    }
                } else {
                    // Even if not in cart, double-check stock
                    if (album.stock <= 0) {
                        showAlert(`Sorry, "${album.prod_name}" is currently out of stock.`);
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
                    albumId: album.id,
                    quantity: 1
                })
            });

            const data = await response.json();
            
            if (response.ok) {
                showAlert(`Added "${album.prod_name}" to cart!`);
                refreshCart(); // Refresh cart to update count
            } else {
                // Handle backend validation errors
                if (response.status === 400 && data.message) {
                    showAlert(data.message);
                } else if (response.status === 400 && data.availableStock !== undefined) {
                    showAlert(`Insufficient stock. ${data.message || `Only ${data.availableStock} available in stock.`}`);
                } else {
                    showAlert(data.message || 'Failed to add item to cart');
                }
            }
        } catch (error) {
            console.error('Error adding to cart:', error);
            showAlert('Failed to add item to cart. Please try again.');
        }
    };

    return (
        <div className="shop-container">
            {/* No Results Popup */}
            {showNoResultsPopup && (
                <div className="no-results-overlay" onClick={() => {
                    // Clear all search parameters from URL first, then close popup
                    setSearchParams({}, { replace: true });
                    setShowNoResultsPopup(false);
                    setSearchQuery('');
                }}>
                    <div className="no-results-popup" onClick={(e) => e.stopPropagation()}>
                        <button 
                            className="no-results-close"
                            onClick={() => {
                                // Clear all search parameters from URL first, then close popup
                                setSearchParams({}, { replace: true });
                                setShowNoResultsPopup(false);
                                setSearchQuery('');
                            }}
                        >
                            ×
                        </button>
                        <p className="no-results-message">item does not exist :(</p>
                    </div>
                </div>
            )}
            {/* Section 1: Discover Musique */}
            <section 
                ref={section1Ref}
                className="shop-section section-1"
                style={{ 
                    backgroundColor: currentVideo.backgroundColor,
                    transition: 'background-color 0.5s ease'
                }}
            >
                {/* Gradient Circles Background */}
                <div className="gradient-circles-container">
                    <div 
                        className="gradient-circle circle-1"
                        style={{
                            background: `radial-gradient(circle, ${currentVideo.gradientColors[0]}80, ${currentVideo.gradientColors[0]}00)`,
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-2"
                        style={{
                            background: `radial-gradient(circle, ${currentVideo.gradientColors[1]}90, ${currentVideo.gradientColors[1]}00)`,
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-3"
                        style={{
                            background: `radial-gradient(circle, ${currentVideo.gradientColors[2]}80, ${currentVideo.gradientColors[2]}00)`,
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-4"
                        style={{
                            background: `radial-gradient(circle, ${currentVideo.gradientColors[0]}70, ${currentVideo.gradientColors[0]}00)`,
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-5"
                        style={{
                            background: `radial-gradient(circle, ${currentVideo.gradientColors[1]}75, ${currentVideo.gradientColors[1]}00)`,
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-6"
                        style={{
                            background: `radial-gradient(circle, ${currentVideo.gradientColors[2]}85, ${currentVideo.gradientColors[2]}00)`,
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-7"
                        style={{
                            background: `radial-gradient(circle, ${currentVideo.gradientColors[0]}65, ${currentVideo.gradientColors[0]}00)`,
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-8"
                        style={{
                            background: `radial-gradient(circle, ${currentVideo.gradientColors[1]}80, ${currentVideo.gradientColors[1]}00)`,
                            transition: 'background 0.5s ease'
                        }}
                    />
                </div>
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

            {/* Section 2: Vinyl Section */}
            <section 
                ref={section2Ref}
                className="shop-section section-2"
                style={{
                    backgroundImage: `url(${vinylBackground})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    backgroundRepeat: 'no-repeat'
                }}
            >
                <div className="vinyl-section-container">
                    <div className="vinyl-section-header">
                        <h2 className="vinyl-section-title">VINYL COLLECTION</h2>
                        <div className="genre-filter-container">
                            <label htmlFor="genre-filter" className="genre-filter-label">Filter by Genre:</label>
                            <select
                                id="genre-filter"
                                className="genre-filter"
                                value={selectedGenre}
                                onChange={(e) => setSelectedGenre(e.target.value)}
                            >
                                <option value="all">All Genres</option>
                                {allGenres.map(genre => (
                                    <option key={genre} value={genre}>{genre}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    {loadingAlbums ? (
                        <div className="albums-loading">
                            <p>Loading albums...</p>
                        </div>
                    ) : (
                        <div 
                            className="albums-grid"
                            ref={albumsGridRef}
                            onMouseDown={handleMouseDown}
                            onMouseLeave={handleMouseLeave}
                            onMouseUp={handleMouseUp}
                            onMouseMove={handleMouseMove}
                        >
                            {filteredAlbums.length === 0 ? (
                                <div className="no-albums">
                                    <p>
                                        {searchQuery && searchType === 'instrument'
                                            ? '' // Don't show message for instrument searches
                                            : searchQuery && (searchType === 'album' || searchType === null)
                                            ? `No albums found matching "${searchQuery}"${selectedGenre !== 'all' ? ` in ${selectedGenre}` : ''}.`
                                            : `No albums found${selectedGenre !== 'all' ? ` in ${selectedGenre}` : ''}.`
                                        }
                                    </p>
                                </div>
                            ) : (
                                filteredAlbums.map((album) => (
                                    <div 
                                        key={album.id} 
                                        data-album-id={album.id}
                                        className="album-card"
                                        onClick={(e) => {
                                            if (!hasDragged.current) {
                                                handleAlbumAddToCart(album);
                                            }
                                        }}
                                    >
                                        <div className="album-card-image-container">
                                            <img
                                                src={`http://localhost:8800/albumCovers/${album.image}`}
                                                alt={album.prod_name}
                                                className="album-card-image"
                                            />
                                            <span className="stock-badge">
                                                {album.stock != null ? `Stock: ${album.stock}` : "Stock: N/A"}
                                            </span>
                                            <div className="album-card-darken"></div>
                                            <div className="album-card-cart-overlay">
                                                <div className="cart-icon-wrapper">
                                                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                        <path d="M7 18C5.9 18 5.01 18.9 5.01 20C5.01 21.1 5.9 22 7 22C8.1 22 9 21.1 9 20C9 18.9 8.1 18 7 18ZM1 2V4H3L6.6 11.59L5.25 14.04C5.09 14.32 5 14.65 5 15C5 16.1 5.9 17 7 17H19V15H7.42C7.28 15 7.17 14.89 7.17 14.75L7.2 14.63L8.1 13H16.55C17.3 13 17.96 12.59 18.3 11.97L21.88 5.48C22.25 4.82 21.77 4 21.01 4H5.21L4.27 2H1ZM17 18C15.9 18 15.01 18.9 15.01 20C15.01 21.1 15.9 22 17 22C18.1 22 19 21.1 19 20C19 18.9 18.1 18 17 18Z" fill="white"/>
                                                    </svg>
                                                </div>
                                                <p className="add-to-cart-text">Add to Cart</p>
                                            </div>
                                        </div>
                                        <div className="album-card-details">
                                            <h3 className="album-card-title">{album.prod_name}</h3>
                                            {album.genre && (
                                                <p className="album-card-genre">{album.genre}</p>
                                            )}
                                            <p className="album-card-price-static">${album.price}</p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
            </section>

            {/* Section 3: Instruments */}
            <section 
                ref={section3Ref}
                className={`shop-section section-3 ${
                    selectedInstrumentType === 'guitar' ? 'guitar-selected' : 
                    selectedInstrumentType === 'piano' ? 'piano-selected' : ''
                }`}
            >
                {/* Gradient Circles Background */}
                <div className="gradient-circles-container">
                    <div 
                        className="gradient-circle circle-1"
                        style={{
                            background: selectedInstrumentType === 'guitar' 
                                ? 'radial-gradient(circle, #B7121FEE, #B7121F00)'
                                : selectedInstrumentType === 'piano'
                                ? 'radial-gradient(circle, #1a1a2aEE, #1a1a2a00)'
                                : 'radial-gradient(circle, #f5f5f5EE, #f5f5f500)',
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-2"
                        style={{
                            background: selectedInstrumentType === 'guitar' 
                                ? 'radial-gradient(circle, #8B0E15FF, #8B0E1500)'
                                : selectedInstrumentType === 'piano'
                                ? 'radial-gradient(circle, #2a2a4aFF, #2a2a4a00)'
                                : 'radial-gradient(circle, #e0e0e0FF, #e0e0e000)',
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-3"
                        style={{
                            background: selectedInstrumentType === 'guitar' 
                                ? 'radial-gradient(circle, #46040aEE, #46040a00)'
                                : selectedInstrumentType === 'piano'
                                ? 'radial-gradient(circle, #3a3a5aEE, #3a3a5a00)'
                                : 'radial-gradient(circle, #d0d0d0EE, #d0d0d000)',
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-4"
                        style={{
                            background: selectedInstrumentType === 'guitar' 
                                ? 'radial-gradient(circle, #B7121FDD, #B7121F00)'
                                : selectedInstrumentType === 'piano'
                                ? 'radial-gradient(circle, #1a1a2aDD, #1a1a2a00)'
                                : 'radial-gradient(circle, #f5f5f5DD, #f5f5f500)',
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-5"
                        style={{
                            background: selectedInstrumentType === 'guitar' 
                                ? 'radial-gradient(circle, #8B0E15CC, #8B0E1500)'
                                : selectedInstrumentType === 'piano'
                                ? 'radial-gradient(circle, #2a2a4aCC, #2a2a4a00)'
                                : 'radial-gradient(circle, #e0e0e0CC, #e0e0e000)',
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-6"
                        style={{
                            background: selectedInstrumentType === 'guitar' 
                                ? 'radial-gradient(circle, #46040aDD, #46040a00)'
                                : selectedInstrumentType === 'piano'
                                ? 'radial-gradient(circle, #3a3a5aDD, #3a3a5a00)'
                                : 'radial-gradient(circle, #d0d0d0DD, #d0d0d000)',
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-7"
                        style={{
                            background: selectedInstrumentType === 'guitar' 
                                ? 'radial-gradient(circle, #B7121FCC, #B7121F00)'
                                : selectedInstrumentType === 'piano'
                                ? 'radial-gradient(circle, #1a1a2aCC, #1a1a2a00)'
                                : 'radial-gradient(circle, #f5f5f5CC, #f5f5f500)',
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-8"
                        style={{
                            background: selectedInstrumentType === 'guitar' 
                                ? 'radial-gradient(circle, #8B0E15CC, #8B0E1500)'
                                : selectedInstrumentType === 'piano'
                                ? 'radial-gradient(circle, #2a2a4aCC, #2a2a4a00)'
                                : 'radial-gradient(circle, #e0e0e0CC, #e0e0e000)',
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-9"
                        style={{
                            background: selectedInstrumentType === 'guitar' 
                                ? 'radial-gradient(circle, #B7121FDD, #B7121F00)'
                                : selectedInstrumentType === 'piano'
                                ? 'radial-gradient(circle, #1a1a2aDD, #1a1a2a00)'
                                : 'radial-gradient(circle, #f5f5f5DD, #f5f5f500)',
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-10"
                        style={{
                            background: selectedInstrumentType === 'guitar' 
                                ? 'radial-gradient(circle, #46040aEE, #46040a00)'
                                : selectedInstrumentType === 'piano'
                                ? 'radial-gradient(circle, #3a3a5aEE, #3a3a5a00)'
                                : 'radial-gradient(circle, #d0d0d0EE, #d0d0d000)',
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-11"
                        style={{
                            background: selectedInstrumentType === 'guitar' 
                                ? 'radial-gradient(circle, #8B0E15FF, #8B0E1500)'
                                : selectedInstrumentType === 'piano'
                                ? 'radial-gradient(circle, #2a2a4aFF, #2a2a4a00)'
                                : 'radial-gradient(circle, #e0e0e0FF, #e0e0e000)',
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-12"
                        style={{
                            background: selectedInstrumentType === 'guitar' 
                                ? 'radial-gradient(circle, #B7121FEE, #B7121F00)'
                                : selectedInstrumentType === 'piano'
                                ? 'radial-gradient(circle, #1a1a2aEE, #1a1a2a00)'
                                : 'radial-gradient(circle, #f5f5f5EE, #f5f5f500)',
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-13"
                        style={{
                            background: selectedInstrumentType === 'guitar' 
                                ? 'radial-gradient(circle, #46040aDD, #46040a00)'
                                : selectedInstrumentType === 'piano'
                                ? 'radial-gradient(circle, #3a3a5aDD, #3a3a5a00)'
                                : 'radial-gradient(circle, #d0d0d0DD, #d0d0d000)',
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-14"
                        style={{
                            background: selectedInstrumentType === 'guitar' 
                                ? 'radial-gradient(circle, #8B0E15EE, #8B0E1500)'
                                : selectedInstrumentType === 'piano'
                                ? 'radial-gradient(circle, #2a2a4aEE, #2a2a4a00)'
                                : 'radial-gradient(circle, #e0e0e0EE, #e0e0e000)',
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-15"
                        style={{
                            background: selectedInstrumentType === 'guitar' 
                                ? 'radial-gradient(circle, #B7121FDD, #B7121F00)'
                                : selectedInstrumentType === 'piano'
                                ? 'radial-gradient(circle, #1a1a2aDD, #1a1a2a00)'
                                : 'radial-gradient(circle, #f5f5f5DD, #f5f5f500)',
                            transition: 'background 0.5s ease'
                        }}
                    />
                    <div 
                        className="gradient-circle circle-16"
                        style={{
                            background: selectedInstrumentType === 'guitar' 
                                ? 'radial-gradient(circle, #46040aEE, #46040a00)'
                                : selectedInstrumentType === 'piano'
                                ? 'radial-gradient(circle, #3a3a5aEE, #3a3a5a00)'
                                : 'radial-gradient(circle, #d0d0d0EE, #d0d0d000)',
                            transition: 'background 0.5s ease'
                        }}
                    />
                </div>
                {/* Guitar Image - Left Side - Always visible */}
                <div 
                    className={`guitar-container ${selectedInstrumentType === 'guitar' ? 'active' : ''}`}
                    onClick={() => {
                        if (selectedInstrumentType === 'guitar') {
                            // If already selected, go back
                            setSelectedInstrumentType(null);
                            setSelectedInstrument(null);
                        } else {
                            // Select guitar
                            setSelectedInstrumentType('guitar');
                            handleInstrumentTypeClick('guitar');
                        }
                    }}
                >
                    <img 
                        src={guitarImage} 
                        alt="Guitar" 
                        className="guitar-image"
                    />
                </div>
                
                {/* Piano Image - Right Side - Always visible */}
                <div 
                    className={`piano-container ${selectedInstrumentType === 'piano' ? 'active' : ''}`}
                    onClick={() => {
                        if (selectedInstrumentType === 'piano') {
                            // If already selected, go back
                            setSelectedInstrumentType(null);
                            setSelectedInstrument(null);
                        } else {
                            // Select piano
                            setSelectedInstrumentType('piano');
                            handleInstrumentTypeClick('piano');
                        }
                    }}
                >
                    <img 
                        src={pianoImage} 
                        alt="Piano" 
                        className="piano-image"
                    />
                </div>

                {!selectedInstrumentType && (
                    <div className="choose-text-container">
                        <h1 className="choose-text">CHOOSE YOUR PARTNER <br /> IN MUSIQUE</h1>
                    </div>
                )}
                {selectedInstrumentType && (
                    <div className="instruments-container">
                        <div className="instruments-header">
                            <h2 className="instruments-title">
                                {selectedInstrumentType === 'guitar' ? 'GUITARS' : 'PIANOS'}
                            </h2>
                            <div className="instruments-controls">
                                <div className="price-filter">
                                    <label>Price Range:</label>
                                    <input
                                        type="number"
                                        placeholder="Min"
                                        value={minPrice}
                                        onChange={(e) => setMinPrice(e.target.value)}
                                        className="price-input"
                                    />
                                    <span>-</span>
                                    <input
                                        type="number"
                                        placeholder="Max"
                                        value={maxPrice}
                                        onChange={(e) => setMaxPrice(e.target.value)}
                                        className="price-input"
                                    />
                                </div>
                                <div className="page-navigation">
                                    <button
                                        className="page-nav-btn"
                                        onClick={() => setCurrentInstrumentPage(prev => Math.max(1, prev - 1))}
                                        disabled={currentInstrumentPage === 1}
                                    >
                                        ‹
                                    </button>
                                    <span className="page-info">
                                        Page {currentInstrumentPage} of {totalPages || 1}
                                    </span>
                                    <button
                                        className="page-nav-btn"
                                        onClick={() => setCurrentInstrumentPage(prev => Math.min(totalPages, prev + 1))}
                                        disabled={currentInstrumentPage >= totalPages}
                                    >
                                        ›
                                    </button>
                                </div>
                            </div>
                        </div>
                        {loadingInstruments ? (
                            <div className="instruments-loading">
                                <p>Loading instruments...</p>
                            </div>
                        ) : filteredInstruments.length === 0 ? (
                            <div className="no-instruments">
                                <p>
                                    {searchQuery 
                                        ? `No instruments found matching "${searchQuery}"${minPrice || maxPrice ? ' in this price range' : ''}.`
                                        : `No instruments available${minPrice || maxPrice ? ' in this price range' : ''}.`
                                    }
                                </p>
                            </div>
                        ) : (
                            <div className="instruments-grid">
                                {paginatedInstruments.map((instrument) => (
                                    <div 
                                        key={instrument.id} 
                                        data-instrument-id={instrument.id}
                                        className="instrument-card"
                                        onClick={() => setSelectedInstrument(instrument)}
                                    >
                                        <div className="instrument-card-image-container">
                                            <img
                                                src={`http://localhost:8800/instrumentImages/${instrument.image}`}
                                                alt={instrument.name}
                                                className="instrument-card-image"
                                            />
                                            <span className="stock-badge">
                                                {instrument.stock != null ? `Stock: ${instrument.stock}` : "Stock: N/A"}
                                            </span>
                                            {instrument.stock <= 0 && (
                                                <div className="out-of-stock-badge">Out of Stock</div>
                                            )}
                                        </div>
                                        <div className="instrument-card-details">
                                            <h3 className="instrument-card-title">{instrument.name}</h3>
                                            <p className="instrument-card-price">${instrument.price}</p>
                                            <div className="instrument-quantity-controls">
                                                <button 
                                                    className="quantity-btn"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleInstrumentQuantityChange(instrument.id, -1);
                                                    }}
                                                >
                                                    −
                                                </button>
                                                <span className="quantity-display">
                                                    {instrumentQuantities[instrument.id] || 1}
                                                </span>
                                                <button 
                                                    className="quantity-btn"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleInstrumentQuantityChange(instrument.id, 1);
                                                    }}
                                                >
                                                    +
                                                </button>
                                            </div>
                                            <button 
                                                className="add-to-cart-instrument-btn"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleInstrumentAddToCart(
                                                        instrument, 
                                                        instrumentQuantities[instrument.id] || 1
                                                    );
                                                }}
                                                disabled={instrument.stock <= 0}
                                            >
                                                Add to Cart
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Instrument Modal/Overlay */}
                {selectedInstrument && (
                    <>
                        <div 
                            className="instrument-overlay" 
                            onClick={() => setSelectedInstrument(null)}
                        />
                    <div className="instrument-panel">
                        <button
                            className="panel-close"
                            onClick={() => setSelectedInstrument(null)}
                            aria-label="Close instrument details"
                        >
                            ×
                        </button>
                        {imageZoom.show && (
                            <div 
                                className="image-zoom-preview"
                                style={{
                                    backgroundImage: `url(http://localhost:8800/instrumentImages/${selectedInstrument.image})`,
                                    backgroundPosition: `${imageZoom.x}% ${imageZoom.y}%`
                                }}
                            />
                        )}
                        <div className="panel-left">
                            <div className="instrument-image-wrapper">
                                <div 
                                    className="instrument-image-zoom-container"
                                    onMouseEnter={() => setImageZoom({ show: true, x: 50, y: 50 })}
                                    onMouseLeave={() => setImageZoom({ show: false, x: 0, y: 0 })}
                                    onMouseMove={(e) => {
                                        const rect = e.currentTarget.getBoundingClientRect();
                                        const x = ((e.clientX - rect.left) / rect.width) * 100;
                                        const y = ((e.clientY - rect.top) / rect.height) * 100;
                                        setImageZoom({ 
                                            show: true, 
                                            x, 
                                            y
                                        });
                                    }}
                                >
                                    <img
                                        className="panel-cover"
                                        src={`http://localhost:8800/instrumentImages/${selectedInstrument.image}`}
                                        alt={selectedInstrument.name}
                                    />
                                </div>
                            </div>
                                <div className="instrument-meta">
                                    <h3>{selectedInstrument.name}</h3>
                                    <p className="instrument-price">${selectedInstrument.price}</p>
                                </div>
                            </div>
                            <div className="panel-right">
                                <h4>Description</h4>
                                <p className="instrument-description">
                                    {selectedInstrument.description || "No description available."}
                                </p>
                                <div className="panel-actions">
                                    <div className="instrument-quantity-controls">
                                        <button 
                                            className="quantity-btn"
                                            onClick={() => {
                                                const currentQty = instrumentQuantities[selectedInstrument.id] || 1;
                                                if (currentQty > 1) {
                                                    handleInstrumentQuantityChange(selectedInstrument.id, -1);
                                                }
                                            }}
                                        >
                                            −
                                        </button>
                                        <span className="quantity-display">
                                            {instrumentQuantities[selectedInstrument.id] || 1}
                                        </span>
                                        <button 
                                            className="quantity-btn"
                                            onClick={() => {
                                                const currentQty = instrumentQuantities[selectedInstrument.id] || 1;
                                                if (currentQty < selectedInstrument.stock) {
                                                    handleInstrumentQuantityChange(selectedInstrument.id, 1);
                                                } else {
                                                    showAlert(`Only ${selectedInstrument.stock} available in stock.`);
                                                }
                                            }}
                                        >
                                            +
                                        </button>
                                    </div>
                                    <button 
                                        className="buy-button"
                                        onClick={() => {
                                            handleInstrumentAddToCart(
                                                selectedInstrument,
                                                instrumentQuantities[selectedInstrument.id] || 1
                                            );
                                        }}
                                        disabled={selectedInstrument.stock <= 0}
                                    >
                                        {selectedInstrument.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </section>
        </div>
    );
};

export default Shop;
