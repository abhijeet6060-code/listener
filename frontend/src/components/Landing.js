import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Music, Play, Users, TrendingUp } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Landing = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    full_name: '',
    role: 'user'
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const payload = isLogin 
        ? { email: formData.email, password: formData.password }
        : formData;

      const response = await axios.post(`${API}${endpoint}`, payload);
      toast.success(isLogin ? 'Welcome back!' : 'Account created successfully!');
      onLogin(response.data.token, response.data.user);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-amber-50 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-rose-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse-custom"></div>
      <div className="absolute bottom-20 right-10 w-72 h-72 bg-amber-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse-custom animation-delay-2000"></div>
      
      {/* Hero Section */}
      <div className="relative z-10">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <nav className="flex justify-between items-center mb-20">
            <div className="flex items-center space-x-3" data-testid="logo">
              <div className="w-12 h-12 bg-gradient-to-br from-rose-500 to-amber-500 rounded-xl flex items-center justify-center">
                <Music className="w-7 h-7 text-white" />
              </div>
              <span className="text-3xl font-bold bg-gradient-to-r from-rose-600 to-amber-600 bg-clip-text text-transparent">Listener</span>
            </div>
            <Button 
              variant="outline" 
              className="border-rose-300 text-rose-600 hover:bg-rose-50 rounded-full px-6"
              data-testid="login-toggle-btn"
              onClick={() => setIsLogin(true)}
            >
              Sign In
            </Button>
          </nav>

          {/* Hero Content */}
          <div className="grid lg:grid-cols-2 gap-12 items-center mb-20">
            {/* Left Side - Hero Text */}
            <div className="space-y-8 animate-fadeIn">
              <h1 className="text-5xl lg:text-6xl font-bold leading-tight text-gray-900">
                Your Music,
                <span className="block bg-gradient-to-r from-rose-500 to-amber-500 bg-clip-text text-transparent mt-2">
                  Anywhere You Go
                </span>
              </h1>
              <p className="text-lg text-gray-600 leading-relaxed">
                Stream unlimited music, discover new artists, and create playlists that match your mood. Join thousands of music lovers today.
              </p>
              <div className="flex flex-wrap gap-4">
                <Button 
                  className="bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 text-white px-8 py-6 text-lg rounded-full shadow-lg hover:shadow-xl"
                  data-testid="get-started-btn"
                  onClick={() => setIsLogin(false)}
                >
                  <Play className="mr-2 h-5 w-5" />
                  Get Started Free
                </Button>
              </div>
              
              {/* Stats */}
              <div className="flex flex-wrap gap-8 pt-8">
                <div className="space-y-1">
                  <div className="text-3xl font-bold text-rose-600">10K+</div>
                  <div className="text-sm text-gray-600">Active Users</div>
                </div>
                <div className="space-y-1">
                  <div className="text-3xl font-bold text-amber-600">50K+</div>
                  <div className="text-sm text-gray-600">Songs Available</div>
                </div>
                <div className="space-y-1">
                  <div className="text-3xl font-bold text-rose-600">1K+</div>
                  <div className="text-sm text-gray-600">Artists</div>
                </div>
              </div>
            </div>

            {/* Right Side - Auth Form */}
            <div className="animate-slideIn">
              <Card className="shadow-2xl border-0 bg-white/80 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-2xl text-center" data-testid="auth-card-title">
                    {isLogin ? 'Welcome Back' : 'Create Account'}
                  </CardTitle>
                  <CardDescription className="text-center">
                    {isLogin ? 'Sign in to continue your music journey' : 'Start your music streaming experience'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-4" data-testid="auth-form">
                    {!isLogin && (
                      <div className="space-y-2">
                        <Label htmlFor="full_name">Full Name</Label>
                        <Input
                          id="full_name"
                          data-testid="full-name-input"
                          placeholder="John Doe"
                          value={formData.full_name}
                          onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                          required={!isLogin}
                          className="border-rose-200 focus:border-rose-400"
                        />
                      </div>
                    )}
                    
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        data-testid="email-input"
                        type="email"
                        placeholder="you@example.com"
                        value={formData.email}
                        onChange={(e) => setFormData({...formData, email: e.target.value})}
                        required
                        className="border-rose-200 focus:border-rose-400"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="password">Password</Label>
                      <Input
                        id="password"
                        data-testid="password-input"
                        type="password"
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={(e) => setFormData({...formData, password: e.target.value})}
                        required
                        className="border-rose-200 focus:border-rose-400"
                      />
                    </div>
                    
                    {!isLogin && (
                      <div className="space-y-2">
                        <Label htmlFor="role">I am a...</Label>
                        <Select 
                          value={formData.role} 
                          onValueChange={(value) => setFormData({...formData, role: value})}
                        >
                          <SelectTrigger data-testid="role-select" className="border-rose-200">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent data-testid="role-select-content">
                            <SelectItem value="user" data-testid="role-option-user">Music Listener</SelectItem>
                            <SelectItem value="artist" data-testid="role-option-artist">Artist/Creator</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                    
                    <Button 
                      type="submit" 
                      className="w-full bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-600 hover:to-amber-600 text-white py-6 rounded-full"
                      disabled={loading}
                      data-testid="auth-submit-btn"
                    >
                      {loading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Create Account')}
                    </Button>
                    
                    <div className="text-center pt-4">
                      <button
                        type="button"
                        onClick={() => setIsLogin(!isLogin)}
                        className="text-rose-600 hover:text-rose-700 text-sm font-medium"
                        data-testid="toggle-auth-mode-btn"
                      >
                        {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
                      </button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Features Section */}
          <div className="py-20">
            <h2 className="text-4xl font-bold text-center mb-4 text-gray-900">Why Choose Listener?</h2>
            <p className="text-center text-gray-600 mb-16 max-w-2xl mx-auto">Experience music streaming like never before with our powerful features</p>
            
            <div className="grid md:grid-cols-3 gap-8">
              <div className="bg-white rounded-2xl p-8 shadow-lg hover-lift border border-rose-100" data-testid="feature-unlimited">
                <div className="w-16 h-16 bg-gradient-to-br from-rose-500 to-rose-600 rounded-2xl flex items-center justify-center mb-6">
                  <Music className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold mb-4 text-gray-900">Unlimited Music</h3>
                <p className="text-gray-600 leading-relaxed">
                  Stream millions of songs across all genres. From classic hits to the latest releases.
                </p>
              </div>
              
              <div className="bg-white rounded-2xl p-8 shadow-lg hover-lift border border-amber-100" data-testid="feature-artists">
                <div className="w-16 h-16 bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl flex items-center justify-center mb-6">
                  <Users className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold mb-4 text-gray-900">Support Artists</h3>
                <p className="text-gray-600 leading-relaxed">
                  Discover independent artists and help them grow their careers with every stream.
                </p>
              </div>
              
              <div className="bg-white rounded-2xl p-8 shadow-lg hover-lift border border-rose-100" data-testid="feature-personalized">
                <div className="w-16 h-16 bg-gradient-to-br from-rose-500 to-amber-500 rounded-2xl flex items-center justify-center mb-6">
                  <TrendingUp className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold mb-4 text-gray-900">Personalized Playlists</h3>
                <p className="text-gray-600 leading-relaxed">
                  Create and manage your own playlists. Your music, organized your way.
                </p>
              </div>
            </div>
          </div>

          {/* CTA Section */}
          <div className="py-20 text-center">
            <div className="bg-gradient-to-r from-rose-500 to-amber-500 rounded-3xl p-12 shadow-2xl">
              <h2 className="text-4xl font-bold text-white mb-6">Ready to Start Listening?</h2>
              <p className="text-white/90 text-lg mb-8 max-w-2xl mx-auto">
                Join our community of music lovers and start your free journey today
              </p>
              <Button 
                className="bg-white text-rose-600 hover:bg-gray-50 px-8 py-6 text-lg rounded-full shadow-lg font-semibold"
                onClick={() => setIsLogin(false)}
                data-testid="cta-join-btn"
              >
                Join Listener Free
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;