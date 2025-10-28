import requests
import sys
import json
from datetime import datetime
import io

class ListenerAPITester:
    def __init__(self, base_url="https://music-stream-1532.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.admin_token = None
        self.user_token = None
        self.artist_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            status = "✅ PASS"
        else:
            status = "❌ FAIL"
        
        result = {
            "test_name": name,
            "status": "PASS" if success else "FAIL",
            "details": details
        }
        self.test_results.append(result)
        print(f"{status} - {name}: {details}")

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None, files=None):
        """Run a single API test"""
        url = f"{self.api_url}{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                if files:
                    # Remove Content-Type for multipart/form-data
                    test_headers.pop('Content-Type', None)
                    response = requests.post(url, data=data, files=files, headers=test_headers)
                else:
                    response = requests.post(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if success and response.content:
                try:
                    response_data = response.json()
                    details += f" | Response: {json.dumps(response_data, indent=2)[:200]}..."
                    self.log_test(name, True, details)
                    return True, response_data
                except:
                    self.log_test(name, True, details)
                    return True, {}
            elif not success:
                try:
                    error_data = response.json()
                    details += f" | Error: {error_data}"
                except:
                    details += f" | Error: {response.text[:200]}"
                self.log_test(name, False, details)
                return False, {}
            else:
                self.log_test(name, True, details)
                return True, {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_admin_login(self):
        """Test admin login with predefined credentials"""
        print("\n🔐 Testing Admin Authentication...")
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "/auth/login",
            200,
            data={"email": "theroyalsvalley@gmail.com", "password": "admin123"}
        )
        if success and 'token' in response:
            self.admin_token = response['token']
            return True
        return False

    def test_user_registration(self):
        """Test user registration"""
        print("\n👤 Testing User Registration...")
        timestamp = datetime.now().strftime('%H%M%S')
        
        # Test regular user registration
        success, response = self.run_test(
            "User Registration",
            "POST",
            "/auth/register",
            200,
            data={
                "email": f"testuser_{timestamp}@example.com",
                "password": "TestPass123!",
                "full_name": "Test User",
                "role": "user"
            }
        )
        if success and 'token' in response:
            self.user_token = response['token']
            return True
        return False

    def test_artist_registration(self):
        """Test artist registration"""
        print("\n🎨 Testing Artist Registration...")
        timestamp = datetime.now().strftime('%H%M%S')
        
        success, response = self.run_test(
            "Artist Registration",
            "POST",
            "/auth/register",
            200,
            data={
                "email": f"testartist_{timestamp}@example.com",
                "password": "TestPass123!",
                "full_name": "Test Artist",
                "role": "artist"
            }
        )
        if success and 'token' in response:
            self.artist_token = response['token']
            return True
        return False

    def test_protected_routes(self):
        """Test protected routes without authentication"""
        print("\n🔒 Testing Protected Routes (No Auth)...")
        
        # Test accessing protected routes without token
        self.run_test("Get Songs (No Auth)", "GET", "/songs", 401)
        self.run_test("Get Playlists (No Auth)", "GET", "/playlists", 401)
        self.run_test("Admin Stats (No Auth)", "GET", "/admin/stats", 401)

    def test_user_endpoints(self):
        """Test user-specific endpoints"""
        if not self.user_token:
            print("❌ Skipping user tests - no user token")
            return
            
        print("\n👤 Testing User Endpoints...")
        headers = {'Authorization': f'Bearer {self.user_token}'}
        
        # Test getting songs (should work for authenticated users)
        self.run_test("Get Songs (User)", "GET", "/songs", 200, headers=headers)
        
        # Test getting playlists
        self.run_test("Get User Playlists", "GET", "/playlists", 200, headers=headers)
        
        # Test creating playlist
        success, playlist_data = self.run_test(
            "Create Playlist",
            "POST",
            "/playlists",
            200,
            data={"name": "Test Playlist", "description": "Test playlist description"},
            headers=headers
        )
        
        # Test accessing admin endpoints (should fail)
        self.run_test("User Access Admin Stats", "GET", "/admin/stats", 403, headers=headers)

    def test_artist_endpoints(self):
        """Test artist-specific endpoints"""
        if not self.artist_token:
            print("❌ Skipping artist tests - no artist token")
            return
            
        print("\n🎨 Testing Artist Endpoints...")
        headers = {'Authorization': f'Bearer {self.artist_token}'}
        
        # Test getting artist songs
        self.run_test("Get Artist Songs", "GET", "/artist/songs", 200, headers=headers)
        
        # Test getting artist stats
        self.run_test("Get Artist Stats", "GET", "/artist/stats", 200, headers=headers)
        
        # Test song upload (with mock file)
        print("Testing Song Upload...")
        mock_audio = io.BytesIO(b"fake audio content")
        mock_audio.name = "test_song.mp3"
        
        files = {'audio_file': ('test_song.mp3', mock_audio, 'audio/mpeg')}
        data = {
            'title': 'Test Song',
            'album': 'Test Album',
            'genre': 'Test Genre',
            'duration': '180'
        }
        
        success, song_data = self.run_test(
            "Upload Song",
            "POST",
            "/songs/upload",
            200,
            data=data,
            files=files,
            headers={'Authorization': f'Bearer {self.artist_token}'}
        )
        
        if success and 'id' in song_data:
            self.uploaded_song_id = song_data['id']
        
        # Test accessing admin endpoints (should fail)
        self.run_test("Artist Access Admin Stats", "GET", "/admin/stats", 403, headers=headers)

    def test_admin_endpoints(self):
        """Test admin-specific endpoints"""
        if not self.admin_token:
            print("❌ Skipping admin tests - no admin token")
            return
            
        print("\n👑 Testing Admin Endpoints...")
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        
        # Test getting admin stats
        self.run_test("Get Admin Stats", "GET", "/admin/stats", 200, headers=headers)
        
        # Test getting pending songs
        self.run_test("Get Pending Songs", "GET", "/admin/pending-songs", 200, headers=headers)
        
        # Test song approval (if we have an uploaded song)
        if hasattr(self, 'uploaded_song_id'):
            # Test with query parameters instead of body
            approve_url = f"/admin/songs/{self.uploaded_song_id}/approve?approved=true"
            success, response = self.run_test(
                "Approve Song",
                "POST",
                approve_url,
                200,
                headers=headers
            )

    def test_song_playback(self):
        """Test song playback functionality"""
        if not self.user_token:
            print("❌ Skipping playback tests - no user token")
            return
            
        print("\n🎵 Testing Song Playback...")
        headers = {'Authorization': f'Bearer {self.user_token}'}
        
        # First get available songs
        success, songs_data = self.run_test("Get Songs for Playback", "GET", "/songs", 200, headers=headers)
        
        if success and songs_data and len(songs_data) > 0:
            song_id = songs_data[0]['id']
            self.run_test(
                "Record Song Play",
                "POST",
                f"/songs/{song_id}/play",
                200,
                data={},
                headers=headers
            )

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🎵 Starting Listener API Tests...")
        print(f"Testing against: {self.base_url}")
        
        # Authentication tests
        admin_login_success = self.test_admin_login()
        user_reg_success = self.test_user_registration()
        artist_reg_success = self.test_artist_registration()
        
        # Protected routes test
        self.test_protected_routes()
        
        # Role-specific tests
        if user_reg_success:
            self.test_user_endpoints()
        
        if artist_reg_success:
            self.test_artist_endpoints()
            
        if admin_login_success:
            self.test_admin_endpoints()
        
        # Playback tests
        self.test_song_playback()
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    tester = ListenerAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/test_reports/backend_test_results.json', 'w') as f:
        json.dump({
            'timestamp': datetime.now().isoformat(),
            'total_tests': tester.tests_run,
            'passed_tests': tester.tests_passed,
            'success_rate': (tester.tests_passed/tester.tests_run)*100 if tester.tests_run > 0 else 0,
            'test_results': tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())