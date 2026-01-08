import { useState, useEffect } from 'react';
import { shortenUrl, getUrls, getAnalytics, deleteUrl } from './api/client';
import type { URLData, Analytics } from './api/client';

function App() {
  const [url, setUrl] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [urls, setUrls] = useState<URLData[]>([]);
  const [selectedAnalytics, setSelectedAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    fetchUrls();
  }, []);

  const fetchUrls = async () => {
    try {
      const data = await getUrls();
      setUrls(data.urls);
    } catch {
      console.error('Failed to fetch URLs');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await shortenUrl(url, customCode || undefined);
      setUrl('');
      setCustomCode('');
      fetchUrls();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to shorten URL');
    } finally {
      setLoading(false);
    }
  };

  const handleViewAnalytics = async (shortCode: string) => {
    try {
      const analytics = await getAnalytics(shortCode);
      setSelectedAnalytics(analytics);
    } catch {
      console.error('Failed to fetch analytics');
    }
  };

  const handleDelete = async (shortCode: string) => {
    if (!confirm('Are you sure you want to delete this URL?')) return;
    try {
      await deleteUrl(shortCode);
      fetchUrls();
      if (selectedAnalytics?.short_code === shortCode) {
        setSelectedAnalytics(null);
      }
    } catch {
      console.error('Failed to delete URL');
    }
  };

  const copyToClipboard = (text: string, code: string) => {
    navigator.clipboard.writeText(text);
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-2">URL Shortener</h1>
          <p className="text-gray-400">Shorten URLs and track analytics</p>
        </div>

        {/* URL Form */}
        <form onSubmit={handleSubmit} className="bg-gray-800 rounded-xl p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Enter URL to shorten..."
              required
              className="flex-1 px-4 py-3 bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value)}
              placeholder="Custom code (optional)"
              className="px-4 py-3 bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 md:w-48"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium transition disabled:opacity-50"
            >
              {loading ? 'Shortening...' : 'Shorten'}
            </button>
          </div>
          {error && <p className="text-red-400 mt-3">{error}</p>}
        </form>

        <div className="grid md:grid-cols-2 gap-8">
          {/* URL List */}
          <div className="bg-gray-800 rounded-xl p-6">
            <h2 className="text-xl font-semibold mb-4">Your URLs</h2>
            {urls.length === 0 ? (
              <p className="text-gray-400">No URLs yet. Create one above!</p>
            ) : (
              <div className="space-y-4">
                {urls.map((item) => (
                  <div key={item.id} className="bg-gray-700 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <a
                        href={item.short_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:underline font-medium"
                      >
                        {item.short_url}
                      </a>
                      <span className="text-sm text-gray-400">
                        {item.click_count} clicks
                      </span>
                    </div>
                    <p className="text-sm text-gray-400 truncate mb-3">
                      {item.original_url}
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => copyToClipboard(item.short_url, item.short_code)}
                        className="px-3 py-1 bg-gray-600 hover:bg-gray-500 rounded text-sm transition"
                      >
                        {copied === item.short_code ? 'Copied!' : 'Copy'}
                      </button>
                      <button
                        onClick={() => handleViewAnalytics(item.short_code)}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-sm transition"
                      >
                        Analytics
                      </button>
                      <button
                        onClick={() => handleDelete(item.short_code)}
                        className="px-3 py-1 bg-red-600 hover:bg-red-700 rounded text-sm transition"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Analytics Panel */}
          <div className="bg-gray-800 rounded-xl p-6">
            <h2 className="text-xl font-semibold mb-4">Analytics</h2>
            {selectedAnalytics ? (
              <div className="space-y-6">
                <div>
                  <p className="text-2xl font-bold text-blue-400">
                    {selectedAnalytics.total_clicks} total clicks
                  </p>
                  <p className="text-sm text-gray-400 truncate">
                    {selectedAnalytics.original_url}
                  </p>
                </div>

                {/* Devices */}
                <div>
                  <h3 className="font-medium mb-2">Devices</h3>
                  <div className="space-y-2">
                    {Object.entries(selectedAnalytics.devices).map(([device, count]) => (
                      <div key={device} className="flex justify-between">
                        <span className="text-gray-300 capitalize">{device}</span>
                        <span className="text-gray-400">{count}</span>
                      </div>
                    ))}
                    {Object.keys(selectedAnalytics.devices).length === 0 && (
                      <p className="text-gray-500">No data yet</p>
                    )}
                  </div>
                </div>

                {/* Browsers */}
                <div>
                  <h3 className="font-medium mb-2">Browsers</h3>
                  <div className="space-y-2">
                    {Object.entries(selectedAnalytics.browsers).map(([browser, count]) => (
                      <div key={browser} className="flex justify-between">
                        <span className="text-gray-300">{browser}</span>
                        <span className="text-gray-400">{count}</span>
                      </div>
                    ))}
                    {Object.keys(selectedAnalytics.browsers).length === 0 && (
                      <p className="text-gray-500">No data yet</p>
                    )}
                  </div>
                </div>

                {/* Operating Systems */}
                <div>
                  <h3 className="font-medium mb-2">Operating Systems</h3>
                  <div className="space-y-2">
                    {Object.entries(selectedAnalytics.operating_systems).map(([os, count]) => (
                      <div key={os} className="flex justify-between">
                        <span className="text-gray-300">{os}</span>
                        <span className="text-gray-400">{count}</span>
                      </div>
                    ))}
                    {Object.keys(selectedAnalytics.operating_systems).length === 0 && (
                      <p className="text-gray-500">No data yet</p>
                    )}
                  </div>
                </div>

                {/* Clicks Over Time */}
                <div>
                  <h3 className="font-medium mb-2">Clicks Over Time</h3>
                  <div className="space-y-2">
                    {Object.entries(selectedAnalytics.clicks_by_date)
                      .sort(([a], [b]) => b.localeCompare(a))
                      .slice(0, 7)
                      .map(([date, count]) => (
                        <div key={date} className="flex justify-between">
                          <span className="text-gray-300">{date}</span>
                          <span className="text-gray-400">{count}</span>
                        </div>
                      ))}
                    {Object.keys(selectedAnalytics.clicks_by_date).length === 0 && (
                      <p className="text-gray-500">No data yet</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-gray-400">
                Select a URL to view its analytics
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-12 text-gray-500 text-sm">
          Built by Xuan Ho
        </div>
      </div>
    </div>
  );
}

export default App;
