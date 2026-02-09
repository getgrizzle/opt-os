'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

export default function SettingsPage() {
  const [form, setForm] = useState({
    name: '',
    domain: '',
    cms_platform: 'webflow' as 'webflow' | 'wordpress',
    cms_api_key: '',
    cms_site_id: '',
    gsc_property_url: '',
    ga4_property_id: '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch('/api/sites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (data.id) {
        setMessage(`Site "${data.name}" created successfully! Refresh to see it in the dropdown.`);
        setForm({
          name: '',
          domain: '',
          cms_platform: 'webflow',
          cms_api_key: '',
          cms_site_id: '',
          gsc_property_url: '',
          ga4_property_id: '',
        });
      } else {
        setMessage(`Error: ${data.error}`);
      }
    } catch (error) {
      setMessage(`Error: ${error instanceof Error ? error.message : 'Failed'}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Settings</h2>
        <p className="text-sm text-gray-500">Add a new site to monitor</p>
      </div>

      {message && (
        <div
          className={`rounded-lg p-3 text-sm ${
            message.startsWith('Error')
              ? 'bg-red-50 text-red-700'
              : 'bg-green-50 text-green-700'
          }`}
        >
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-gray-200 bg-white p-6">
        <h3 className="text-sm font-medium text-gray-900">Add New Site</h3>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Site Name
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="My Agency Site"
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Domain
            </label>
            <input
              type="text"
              required
              value={form.domain}
              onChange={(e) => setForm({ ...form, domain: e.target.value })}
              placeholder="example.com"
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            CMS Platform
          </label>
          <select
            value={form.cms_platform}
            onChange={(e) =>
              setForm({
                ...form,
                cms_platform: e.target.value as 'webflow' | 'wordpress',
              })
            }
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="webflow">Webflow</option>
            <option value="wordpress">WordPress</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              CMS API Key
            </label>
            <input
              type="password"
              value={form.cms_api_key}
              onChange={(e) => setForm({ ...form, cms_api_key: e.target.value })}
              placeholder="Webflow API token"
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              CMS Site ID
            </label>
            <input
              type="text"
              value={form.cms_site_id}
              onChange={(e) => setForm({ ...form, cms_site_id: e.target.value })}
              placeholder="Webflow site ID"
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Google Search Console Property URL
          </label>
          <input
            type="text"
            value={form.gsc_property_url}
            onChange={(e) =>
              setForm({ ...form, gsc_property_url: e.target.value })
            }
            placeholder="https://example.com/ or sc-domain:example.com"
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            GA4 Property ID
          </label>
          <input
            type="text"
            value={form.ga4_property_id}
            onChange={(e) =>
              setForm({ ...form, ga4_property_id: e.target.value })
            }
            placeholder="properties/123456789"
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <Button type="submit" loading={saving}>
          {saving ? 'Adding...' : 'Add Site'}
        </Button>
      </form>
    </div>
  );
}
