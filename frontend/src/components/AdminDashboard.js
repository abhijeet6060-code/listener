import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Music, LogOut, CheckCircle, XCircle, Users, BarChart } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AdminDashboard = ({ user, onLogout }) => {
  const [pendingSongs, setPendingSongs] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSong, setSelectedSong] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);

  const token = localStorage.getItem('token');
  const config = { headers: { Authorization: `Bearer ${token}` } };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      const [songsRes, statsRes] = await Promise.all([
        axios.get(`${API}/admin/pending-songs`, config),
        axios.get(`${API}/admin/stats`, config)
      ]);
      setPendingSongs(songsRes.data);
      setStats(statsRes.data);
    } catch (error) {
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (songId) => {
    try {
      await axios.post(`${API}/admin/songs/${songId}/approve`, { approved: true }, config);
      toast.success('Song approved!');
      fetchAdminData();
    } catch (error) {
      toast.error('Failed to approve song');
    }
  };

  const handleReject = async () => {
    if (!selectedSong) return;
    
    try {
      await axios.post(
        `${API}/admin/songs/${selectedSong.id}/approve`, 
        { approved: false, reason: rejectionReason },
        config
      );
      toast.success('Song rejected');
      setDialogOpen(false);
      setRejectionReason('');
      setSelectedSong(null);
      fetchAdminData();
    } catch (error) {
      toast.error('Failed to reject song');
    }
  };

  const openRejectDialog = (song) => {
    setSelectedSong(song);
    setDialogOpen(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-amber-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-rose-100 sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3" data-testid="admin-dashboard-logo">
              <div className="w-10 h-10 bg-gradient-to-br from-rose-500 to-amber-500 rounded-lg flex items-center justify-center">
                <Music className="w-6 h-6 text-white" />
              </div>
              <div>
                <span className="text-2xl font-bold bg-gradient-to-r from-rose-600 to-amber-600 bg-clip-text text-transparent">Listener</span>
                <span className="block text-xs text-gray-500">Admin Dashboard</span>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="text-sm font-medium text-gray-900" data-testid="admin-name">{user.full_name}</div>
                <div className="text-xs text-gray-500">{user.email}</div>
              </div>
              <Button 
                variant="outline" 
                className="border-rose-300 text-rose-600 hover:bg-rose-50 rounded-full"
                onClick={onLogout}
                data-testid="admin-logout-btn"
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
            <Card className="border-0 shadow-lg bg-gradient-to-br from-rose-500 to-rose-600 text-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-rose-100">Total Users</p>
                    <p className="text-3xl font-bold" data-testid="total-users-stat">{stats.total_users}</p>
                  </div>
                  <Users className="w-10 h-10 text-rose-100" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="border-0 shadow-lg bg-gradient-to-br from-amber-500 to-amber-600 text-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-amber-100">Total Songs</p>
                    <p className="text-3xl font-bold" data-testid="total-songs-admin-stat">{stats.total_songs}</p>
                  </div>
                  <Music className="w-10 h-10 text-amber-100" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="border-0 shadow-lg bg-gradient-to-br from-green-500 to-green-600 text-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-green-100">Approved Songs</p>
                    <p className="text-3xl font-bold" data-testid="approved-songs-admin-stat">{stats.approved_songs}</p>
                  </div>
                  <CheckCircle className="w-10 h-10 text-green-100" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-500 to-purple-600 text-white">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-purple-100">Pending Review</p>
                    <p className="text-3xl font-bold" data-testid="pending-songs-admin-stat">{stats.pending_songs}</p>
                  </div>
                  <BarChart className="w-10 h-10 text-purple-100" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Pending Songs Section */}
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl">Pending Song Approvals</CardTitle>
            <CardDescription>Review and approve or reject songs from artists</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-20">
                <div className="spinner"></div>
              </div>
            ) : pendingSongs.length === 0 ? (
              <div className="text-center py-20" data-testid="no-pending-songs-message">
                <Music className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 text-lg">No pending songs</p>
                <p className="text-gray-400">All songs have been reviewed</p>
              </div>
            ) : (
              <div className="space-y-4" data-testid="pending-songs-list">
                {pendingSongs.map((song) => (
                  <Card key={song.id} className="border border-rose-100" data-testid={`pending-song-card-${song.id}`}>
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-4 flex-1">
                          <div className="w-20 h-20 bg-gradient-to-br from-rose-100 to-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                            {song.cover_image_url ? (
                              <img src={song.cover_image_url} alt={song.title} className="w-full h-full object-cover rounded-lg" />
                            ) : (
                              <Music className="w-10 h-10 text-rose-500" />
                            )}
                          </div>
                          
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg text-gray-900 mb-1" data-testid={`pending-song-title-${song.id}`}>{song.title}</h3>
                            <p className="text-sm text-gray-600 mb-2" data-testid={`pending-song-artist-${song.id}`}>
                              Artist: {song.artist_name}
                            </p>
                            <div className="flex flex-wrap gap-2 text-xs text-gray-500">
                              {song.album && <span className="px-2 py-1 bg-gray-100 rounded">Album: {song.album}</span>}
                              {song.genre && <span className="px-2 py-1 bg-gray-100 rounded">Genre: {song.genre}</span>}
                              {song.duration && <span className="px-2 py-1 bg-gray-100 rounded">Duration: {song.duration}s</span>}
                            </div>
                            <p className="text-xs text-gray-400 mt-2">
                              Uploaded: {new Date(song.upload_date).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex space-x-2 ml-4">
                          <Button
                            className="bg-green-500 hover:bg-green-600 text-white"
                            onClick={() => handleApprove(song.id)}
                            data-testid={`approve-song-btn-${song.id}`}
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Approve
                          </Button>
                          
                          <Button
                            variant="destructive"
                            className="bg-red-500 hover:bg-red-600"
                            onClick={() => openRejectDialog(song)}
                            data-testid={`reject-song-btn-${song.id}`}
                          >
                            <XCircle className="w-4 h-4 mr-2" />
                            Reject
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Rejection Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent data-testid="reject-dialog">
          <DialogHeader>
            <DialogTitle>Reject Song</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting "{selectedSong?.title}"
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="rejection-reason">Rejection Reason</Label>
              <Textarea
                id="rejection-reason"
                data-testid="rejection-reason-input"
                placeholder="e.g., Copyright issue, Poor quality, Inappropriate content..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={4}
                className="border-rose-200"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setDialogOpen(false)}
              data-testid="cancel-reject-btn"
            >
              Cancel
            </Button>
            <Button 
              variant="destructive"
              className="bg-red-500 hover:bg-red-600"
              onClick={handleReject}
              data-testid="confirm-reject-btn"
            >
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminDashboard;