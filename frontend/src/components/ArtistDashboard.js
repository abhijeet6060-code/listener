import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Music, LogOut, Upload, BarChart, Clock, CheckCircle, XCircle } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ArtistDashboard = ({ user, onLogout, playSong }) => {
  const [songs, setSongs] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    title: '',
    album: '',
    genre: '',
    duration: ''
  });
  const [audioFile, setAudioFile] = useState(null);
  const [coverImage, setCoverImage] = useState(null);

  const token = localStorage.getItem('token');
  const config = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    fetchArtistData();
  }, []);

  const fetchArtistData = async () => {
    try {
      const [songsRes, statsRes] = await Promise.all([
        axios.get(`${API}/artist/songs`, config),
        axios.get(`${API}/artist/stats`, config)
      ]);
      setSongs(songsRes.data);
      setStats(statsRes.data);
    } catch (error) {
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!audioFile) {
      toast.error('Please select an audio file');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('title', uploadForm.title);
    formData.append('album', uploadForm.album);
    formData.append('genre', uploadForm.genre);
    if (uploadForm.duration) formData.append('duration', uploadForm.duration);
    formData.append('audio_file', audioFile);
    if (coverImage) formData.append('cover_image', coverImage);

    try {
      await axios.post(`${API}/songs/upload`, formData, {
        ...config,
        headers: {
          ...config.headers,
          'Content-Type': 'multipart/form-data'
        }
      });
      toast.success('Song uploaded! Awaiting admin approval.');
      setUploadForm({ title: '', album: '', genre: '', duration: '' });
      setAudioFile(null);
      setCoverImage(null);
      fetchArtistData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'approved': return 'text-green-600 bg-green-50';
      case 'pending': return 'text-amber-600 bg-amber-50';
      case 'rejected': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'approved': return <CheckCircle className="w-4 h-4" />;
      case 'pending': return <Clock className="w-4 h-4" />;
      case 'rejected': return <XCircle className="w-4 h-4" />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-amber-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-rose-100 sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3" data-testid="artist-dashboard-logo">
              <div className="w-10 h-10 bg-gradient-to-br from-rose-500 to-amber-500 rounded-lg flex items-center justify-center">
                <Music className="w-6 h-6 text-white" />
              </div>
              <div>
                <span className="text-2xl font-bold bg-gradient-to-r from-rose-600 to-amber-600 bg-clip-text text-transparent">Listener</span>
                <span className="block text-xs text-gray-500">Artist Dashboard</span>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="text-sm font-medium text-gray-900" data-testid="artist-name">{user.full_name}</div>
                <div className="text-xs text-gray-500">{user.email}</div>
              </div>
              <Button 
                variant="outline" 
                className="border-rose-300 text-rose-600 hover:bg-rose-50 rounded-full"
                onClick={onLogout}
                data-testid="artist-logout-btn"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Stats Cards */}
        {stats && (
          <div className="grid md:grid-cols-4 gap-6 mb-8">
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Songs</p>
                    <p className="text-3xl font-bold text-gray-900" data-testid="total-songs-stat">{stats.total_songs}</p>
                  </div>
                  <Music className="w-10 h-10 text-rose-500" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Approved</p>
                    <p className="text-3xl font-bold text-green-600" data-testid="approved-songs-stat">{stats.approved_songs}</p>
                  </div>
                  <CheckCircle className="w-10 h-10 text-green-500" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Pending</p>
                    <p className="text-3xl font-bold text-amber-600" data-testid="pending-songs-stat">{stats.pending_songs}</p>
                  </div>
                  <Clock className="w-10 h-10 text-amber-500" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Plays</p>
                    <p className="text-3xl font-bold text-rose-600" data-testid="total-plays-stat">{stats.total_plays}</p>
                  </div>
                  <BarChart className="w-10 h-10 text-rose-500" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <Tabs defaultValue="upload" className="space-y-6" data-testid="artist-tabs">
          <TabsList className="bg-white border border-rose-100">
            <TabsTrigger value="upload" data-testid="upload-tab">Upload Song</TabsTrigger>
            <TabsTrigger value="songs" data-testid="my-songs-tab">My Songs</TabsTrigger>
          </TabsList>

          {/* Upload Tab */}
          <TabsContent value="upload">
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="w-6 h-6 text-rose-600" />
                  Upload New Song
                </CardTitle>
                <CardDescription>Share your music with the world</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpload} className="space-y-6" data-testid="upload-form">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="title">Song Title *</Label>
                      <Input
                        id="title"
                        data-testid="song-title-input"
                        value={uploadForm.title}
                        onChange={(e) => setUploadForm({...uploadForm, title: e.target.value})}
                        required
                        className="border-rose-200"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="album">Album</Label>
                      <Input
                        id="album"
                        data-testid="song-album-input"
                        value={uploadForm.album}
                        onChange={(e) => setUploadForm({...uploadForm, album: e.target.value})}
                        className="border-rose-200"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="genre">Genre</Label>
                      <Input
                        id="genre"
                        data-testid="song-genre-input"
                        value={uploadForm.genre}
                        onChange={(e) => setUploadForm({...uploadForm, genre: e.target.value})}
                        placeholder="Pop, Rock, Jazz..."
                        className="border-rose-200"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="duration">Duration (seconds)</Label>
                      <Input
                        id="duration"
                        data-testid="song-duration-input"
                        type="number"
                        value={uploadForm.duration}
                        onChange={(e) => setUploadForm({...uploadForm, duration: e.target.value})}
                        placeholder="180"
                        className="border-rose-200"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="audio">Audio File *</Label>
                    <Input
                      id="audio"
                      data-testid="audio-file-input"
                      type="file"
                      accept="audio/*"
                      onChange={(e) => setAudioFile(e.target.files[0])}
                      required
                      className="border-rose-200"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="cover">Cover Image</Label>
                    <Input
                      id="cover"
                      data-testid="cover-image-input"
                      type="file"
                      accept="image/*"
                      onChange={(e) => setCoverImage(e.target.files[0])}
                      className="border-rose-200"
                    />
                  </div>
                  
                  <Button 
                    type="submit" 
                    className="bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 text-white px-8"
                    disabled={uploading}
                    data-testid="upload-submit-btn"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    {uploading ? 'Uploading...' : 'Upload Song'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Songs Tab */}
          <TabsContent value="songs">
            {loading ? (
              <div className="flex justify-center py-20">
                <div className="spinner"></div>
              </div>
            ) : (
              <div className="space-y-4" data-testid="artist-songs-list">
                {songs.map((song) => (
                  <Card key={song.id} className="border-0 shadow-lg" data-testid={`artist-song-card-${song.id}`}>
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="w-16 h-16 bg-gradient-to-br from-rose-100 to-amber-100 rounded-lg flex items-center justify-center">
                            {song.cover_image_url ? (
                              <img src={song.cover_image_url} alt={song.title} className="w-full h-full object-cover rounded-lg" />
                            ) : (
                              <Music className="w-8 h-8 text-rose-500" />
                            )}
                          </div>
                          <div>
                            <h3 className="font-semibold text-lg text-gray-900" data-testid={`artist-song-title-${song.id}`}>{song.title}</h3>
                            <p className="text-sm text-gray-600">{song.album || 'Single'} • {song.genre || 'Uncategorized'}</p>
                            <p className="text-xs text-gray-500 mt-1">{song.play_count || 0} plays</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-4">
                          <span className={`px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2 ${getStatusColor(song.status)}`} data-testid={`artist-song-status-${song.id}`}>
                            {getStatusIcon(song.status)}
                            {song.status.charAt(0).toUpperCase() + song.status.slice(1)}
                          </span>
                          
                          {song.status === 'rejected' && song.rejection_reason && (
                            <div className="text-sm text-red-600" data-testid={`rejection-reason-${song.id}`}>
                              Reason: {song.rejection_reason}
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                
                {songs.length === 0 && (
                  <div className="text-center py-20" data-testid="no-artist-songs-message">
                    <Music className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 text-lg">No songs uploaded yet</p>
                    <p className="text-gray-400">Upload your first song to get started</p>
                  </div>
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default ArtistDashboard;