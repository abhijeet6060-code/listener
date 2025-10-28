import { useState, useEffect, useRef } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import Landing from "@/components/Landing";
import Dashboard from "@/components/Dashboard";
import ArtistDashboard from "@/components/ArtistDashboard";
import AdminDashboard from "@/components/AdminDashboard";
import Player from "@/components/Player";
import { Toaster } from "@/components/ui/sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [user, setUser] = useState(null);
  const [currentSong, setCurrentSong] = useState(null);
  const [queue, setQueue] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (token && userData) {
      setUser(JSON.parse(userData));
    }
    setLoading(false);
  }, []);

  const handleLogin = (token, userData) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setCurrentSong(null);
    setQueue([]);
    setIsPlaying(false);
  };

  const playSong = async (song) => {
    setCurrentSong(song);
    setIsPlaying(true);
    
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API}/songs/${song.id}/play`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (error) {
      console.error('Error recording play:', error);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-gradient-to-br from-rose-50 to-amber-50 flex items-center justify-center">
      <div className="text-2xl font-semibold text-rose-600">Loading...</div>
    </div>;
  }

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={
            !user ? <Landing onLogin={handleLogin} /> : 
            user.role === 'admin' ? <Navigate to="/admin" /> :
            user.role === 'artist' ? <Navigate to="/artist" /> :
            <Navigate to="/dashboard" />
          } />
          
          <Route path="/dashboard" element={
            user && user.role === 'user' ? 
            <Dashboard user={user} onLogout={handleLogout} playSong={playSong} /> : 
            <Navigate to="/" />
          } />
          
          <Route path="/artist" element={
            user && user.role === 'artist' ? 
            <ArtistDashboard user={user} onLogout={handleLogout} playSong={playSong} /> : 
            <Navigate to="/" />
          } />
          
          <Route path="/admin" element={
            user && user.role === 'admin' ? 
            <AdminDashboard user={user} onLogout={handleLogout} /> : 
            <Navigate to="/" />
          } />
        </Routes>
      </BrowserRouter>

      {currentSong && (
        <Player 
          song={currentSong}
          isPlaying={isPlaying}
          setIsPlaying={setIsPlaying}
          queue={queue}
          setQueue={setQueue}
          onNext={() => {
            if (queue.length > 0) {
              const nextSong = queue[0];
              setQueue(queue.slice(1));
              playSong(nextSong);
            }
          }}
        />
      )}
      
      <Toaster />
    </div>
  );
}

export default App;