import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';

export function ApiConnectionTest() {
  const [tests, setTests] = useState<{ name: string; status: 'pending' | 'loading' | 'success' | 'error'; message?: string }[]>([
    { name: 'Backend Health Check', status: 'pending' },
    { name: 'Register User', status: 'pending' },
    { name: 'Login User', status: 'pending' },
    { name: 'Fetch Jobs', status: 'pending' },
  ]);

  const runTests = async () => {
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    const newTests = [...tests];

    // Test 1: Health Check
    newTests[0].status = 'loading';
    setTests([...newTests]);
    try {
      const res = await fetch(`${API_URL}/api/health`);
      const data = await res.json();
      if (data.status === 'ok') {
        newTests[0].status = 'success';
        newTests[0].message = 'Backend is running!';
      } else {
        newTests[0].status = 'error';
        newTests[0].message = 'Unexpected response';
      }
    } catch (err) {
      newTests[0].status = 'error';
      newTests[0].message = 'Cannot connect to backend. Is it running on port 3000?';
    }
    setTests([...newTests]);

    // Test 2: Register
    newTests[1].status = 'loading';
    setTests([...newTests]);
    const testEmail = `test${Date.now()}@demo.com`;
    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Test User',
          email: testEmail,
          password: 'password123',
          role: 'worker'
        })
      });
      const data = await res.json();
      if (data.success) {
        newTests[1].status = 'success';
        newTests[1].message = `Registered: ${testEmail}`;
        localStorage.setItem('testToken', data.data.token);
        localStorage.setItem('testUserId', data.data.user.id);
      } else {
        newTests[1].status = 'error';
        newTests[1].message = data.error || 'Registration failed';
      }
    } catch (err: any) {
      newTests[1].status = 'error';
      newTests[1].message = err.message;
    }
    setTests([...newTests]);

    // Test 3: Login
    newTests[2].status = 'loading';
    setTests([...newTests]);
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testEmail,
          password: 'password123'
        })
      });
      const data = await res.json();
      if (data.success) {
        newTests[2].status = 'success';
        newTests[2].message = 'Login successful, token received';
      } else {
        newTests[2].status = 'error';
        newTests[2].message = data.error || 'Login failed';
      }
    } catch (err: any) {
      newTests[2].status = 'error';
      newTests[2].message = err.message;
    }
    setTests([...newTests]);

    // Test 4: Fetch Jobs
    newTests[3].status = 'loading';
    setTests([...newTests]);
    try {
      const res = await fetch(`${API_URL}/api/jobs`);
      const data = await res.json();
      if (data.success) {
        newTests[3].status = 'success';
        newTests[3].message = `Found ${data.data.length} job(s)`;
      } else {
        newTests[3].status = 'error';
        newTests[3].message = data.error;
      }
    } catch (err: any) {
      newTests[3].status = 'error';
      newTests[3].message = err.message;
    }
    setTests([...newTests]);
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>API Connection Test</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          {tests.map((test, idx) => (
            <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                {test.status === 'loading' && <Loader2 className="w-5 h-5 animate-spin text-blue-500" />}
                {test.status === 'success' && <CheckCircle className="w-5 h-5 text-green-500" />}
                {test.status === 'error' && <XCircle className="w-5 h-5 text-red-500" />}
                {test.status === 'pending' && <div className="w-5 h-5 rounded-full border-2 border-gray-300" />}
                <span className="font-medium">{test.name}</span>
              </div>
              <div className="text-sm text-gray-600">
                {test.status === 'success' && <span className="text-green-600">✓</span>}
                {test.status === 'error' && <span className="text-red-600">✗</span>}
                {test.status === 'pending' && <span className="text-gray-400">○</span>}
              </div>
            </div>
          ))}
        </div>
        {tests.some(t => t.message) && (
          <div className="space-y-2">
            {tests.filter(t => t.message).map((test, idx) => (
              <div key={idx} className={`text-sm p-2 rounded ${test.status === 'success' ? 'bg-green-50 text-green-700' : test.status === 'error' ? 'bg-red-50 text-red-700' : 'bg-gray-50'}`}>
                <strong>{test.name}:</strong> {test.message}
              </div>
            ))}
          </div>
        )}
        <Button onClick={runTests} className="w-full" disabled={tests.some(t => t.status === 'loading')}>
          {tests.some(t => t.status === 'loading') ? 'Running Tests...' : 'Run Connection Tests'}
        </Button>
        <p className="text-xs text-gray-500 text-center">
          Make sure backend is running on http://localhost:3000
        </p>
      </CardContent>
    </Card>
  );
}
