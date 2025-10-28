import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Music, LogOut, Play, Plus, List, Search } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = ({ user, onLogout, playSong }) => {
  const [songs, setSongs] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [selectedPlaylist, setSelectedPlaylist] = useState(null);

  const token = localStorage.getItem('token');
  const config = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    fetchSongs();
    fetchPlaylists();
  }, []);

  const fetchSongs = async () => {
    try {
      const response = await axios.get(`${API}/songs`, config);
      setSongs(response.data);
    } catch (error) {
      toast.error('Failed to fetch songs');
    } finally {
      setLoading(false);
    }
  };

  const fetchPlaylists = async () => {
    try {
      const response = await axios.get(`${API}/playlists`, config);
      setPlaylists(response.data);
    } catch (error) {
      toast.error('Failed to fetch playlists');
    }
  };

  const createPlaylist = async () => {
    if (!newPlaylistName.trim()) return;
    
    try {
      await axios.post(`${API}/playlists`, { name: newPlaylistName }, config);
      toast.success('Playlist created!');
      setNewPlaylistName('');
      fetchPlaylists();
    } catch (error) {
      toast.error('Failed to create playlist');
    }
  };

  const addToPlaylist = async (playlistId, songId) => {
    try {
      await axios.post(`${API}/playlists/${playlistId}/songs/${songId}`, {}, config);
      toast.success('Song added to playlist!');
    } catch (error) {
      toast.error('Failed to add song');
    }
  };

  const filteredSongs = songs.filter(song => 
    song.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    song.artist_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-amber-50 pb-32">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-rose-100 sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3" data-testid="dashboard-logo">
              <div className="w-10 h-10 bg-gradient-to-br from-rose-500 to-amber-500 rounded-lg flex items-center justify-center">
                <Music className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-bold bg-gradient-to-r from-rose-600 to-amber-600 bg-clip-text text-transparent">Listener</span>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="text-sm font-medium text-gray-900" data-testid="user-name">{user.full_name}</div>
                <div className="text-xs text-gray-500">{user.email}</div>
              </div>
              <Button 
                variant="outline" 
                className="border-rose-300 text-rose-600 hover:bg-rose-50 rounded-full"
                onClick={onLogout}
                data-testid="logout-btn"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <Tabs defaultValue="browse" className="space-y-6" data-testid="dashboard-tabs">
          <TabsList className="bg-white border border-rose-100">
            <TabsTrigger value="browse" data-testid="browse-tab">Browse Music</TabsTrigger>
            <TabsTrigger value="playlists" data-testid="playlists-tab">My Playlists</TabsTrigger>
          </TabsList>

          {/* Browse Tab */}
          <TabsContent value="browse" className="space-y-6">
            {/* Search */}
            <div className="relative max-w-2xl">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                placeholder="Search songs or artists..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 py-6 border-rose-200 focus:border-rose-400 rounded-full"
                data-testid="search-input"
              />
            </div>

            {/* Songs Grid */}
            {loading ? (
              <div className="flex justify-center py-20">
                <div className="spinner"></div>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" data-testid="songs-grid">
                {filteredSongs.map((song) => (
                  <Card key={song.id} className="song-card border-0 shadow-lg overflow-hidden" data-testid={`song-card-${song.id}`}>
                    <div className="aspect-square bg-gradient-to-br from-rose-100 to-amber-100 relative group">
                      {song.cover_image_url && (
                        <img src={song.cover_image_url} alt={song.title} className="w-full h-full object-cover" />
                      )}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex items-center justify-center">
                        <Button
                          className="opacity-0 group-hover:opacity-100 bg-white text-rose-600 hover:bg-rose-50 rounded-full w-14 h-14 shadow-xl"
                          onClick={() => playSong(song)}
                          data-testid={`play-song-btn-${song.id}`}
                        >
                          <Play className="w-6 h-6" />
                        </Button>
                      </div>
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-lg truncate text-gray-900" data-testid={`song-title-${song.id}`}>{song.title}</h3>
                      <p className="text-sm text-gray-600 truncate" data-testid={`song-artist-${song.id}`}>{song.artist_name}</p>
                      <div className="flex items-center justify-between mt-3">
                        <span className="text-xs text-gray-500">{song.play_count || 0} plays</span>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="ghost" size="sm" className="text-rose-600" data-testid={`add-to-playlist-btn-${song.id}`}>
                              <Plus className="w-4 h-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Add to Playlist</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-2">
                              {playlists.map((playlist) => (
                                <Button
                                  key={playlist.id}
                                  variant="outline"
                                  className="w-full justify-start"
                                  onClick={() => addToPlaylist(playlist.id, song.id)}
                                  data-testid={`playlist-option-${playlist.id}`}
                                >
                                  {playlist.name}
                                </Button>
                              ))}
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {filteredSongs.length === 0 && !loading && (
              <div className="text-center py-20" data-testid="no-songs-message">
                <Music className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 text-lg">No songs found</p>
              </div>
            )}
          </TabsContent>

          {/* Playlists Tab */}
          <TabsContent value="playlists" className="space-y-6">
            {/* Create Playlist */}
            <Card className="border-rose-200">
              <CardHeader>
                <CardTitle>Create New Playlist</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4">
                  <Input
                    placeholder="Playlist name..."
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                    className="border-rose-200"
                    data-testid="new-playlist-input"
                  />
                  <Button 
                    onClick={createPlaylist}
                    className="bg-gradient-to-r from-rose-500 to-amber-500 text-white"
                    data-testid="create-playlist-btn"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Playlists Grid */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="playlists-grid">
              {playlists.map((playlist) => (
                <Card key={playlist.id} className="border-0 shadow-lg hover-lift" data-testid={`playlist-card-${playlist.id}`}>
                  <div className="aspect-square bg-gradient-to-br from-rose-200 to-amber-200 flex items-center justify-center">
                    <List className="w-16 h-16 text-white" />
                  </div>
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-lg truncate" data-testid={`playlist-name-${playlist.id}`}>{playlist.name}</h3>
                    <p className="text-sm text-gray-600">{playlist.song_ids.length} songs</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {playlists.length === 0 && (
              <div className="text-center py-20" data-testid="no-playlists-message">
                <List className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 text-lg">No playlists yet</p>
                <p className="text-gray-400">Create your first playlist to get started</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Dashboard;