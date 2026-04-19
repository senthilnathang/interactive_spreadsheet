import React, { useState, useMemo } from 'react';
import { 
  Link, 
  Copy, 
  Check, 
  Users, 
  Globe, 
  Lock,
  Clock,
  Trash2,
  Mail,
  Share2
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import type { ShareLink } from '@/types/datasource.types';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  resourceType: 'dashboard' | 'query' | 'chart';
  resourceId: string;
  resourceName: string;
}

export function ShareModal({ isOpen, onClose, resourceType, resourceId, resourceName }: ShareModalProps) {
  const { shareLinks, createShareLink, revokeShareLink } = useAuthStore();
  const [permission, setPermission] = useState<'view' | 'edit'>('view');
  const [expiresIn, setExpiresIn] = useState<'never' | '1h' | '24h' | '7d'>('never');
  const [copied, setCopied] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const existingLinks = useMemo(() => 
    shareLinks.filter(l => l.resourceType === resourceType && l.resourceId === resourceId),
    [shareLinks, resourceType, resourceId]
  );

  const handleCreateLink = () => {
    const expiresAt = expiresIn === 'never' 
      ? undefined 
      : Date.now() + (expiresIn === '1h' ? 3600000 : expiresIn === '24h' ? 86400000 : 604800000);

    const token = createShareLink({
      resourceType,
      resourceId,
      permissions: permission,
      expiresAt,
      createdBy: 'current-user',
    });

    setCopied(token);
    setTimeout(() => {
      setCopied(null);
      setShowCreate(false);
    }, 2000);
  };

  const handleCopy = (link: ShareLink) => {
    const url = `${window.location.origin}/share/${link.token}`;
    navigator.clipboard.writeText(url);
    setCopied(link.token);
    setTimeout(() => setCopied(null), 2000);
  };

  const getShareUrl = (link: ShareLink) => {
    return `${window.location.origin}/share/${link.token}`;
  };

  const formatExpiry = (expiresAt?: number) => {
    if (!expiresAt) return 'Never';
    const diff = expiresAt - Date.now();
    if (diff < 0) return 'Expired';
    if (diff < 3600000) return `${Math.floor(diff / 60000)} min`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} hours`;
    return `${Math.floor(diff / 86400000)} days`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      
      <div className="relative w-full max-w-lg bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/20 rounded-lg">
              <Share2 className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-200">Share {resourceType}</h2>
              <p className="text-sm text-slate-400">{resourceName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-6">
          {existingLinks.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-slate-400 mb-3">Active Links</h3>
              <div className="space-y-2">
                {existingLinks.map((link) => (
                  <div
                    key={link.id}
                    className="flex items-center justify-between p-4 bg-slate-700/50 border border-slate-700 rounded-xl"
                  >
                    <div className="flex items-center gap-3">
                      {link.permissions === 'view' ? (
                        <Globe className="w-4 h-4 text-green-400" />
                      ) : (
                        <Users className="w-4 h-4 text-blue-400" />
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-slate-200 capitalize">
                            {link.permissions}
                          </span>
                          <span className="text-slate-500">•</span>
                          <div className="flex items-center gap-1 text-xs text-slate-500">
                            <Clock className="w-3 h-3" />
                            {formatExpiry(link.expiresAt)}
                          </div>
                        </div>
                        <p className="text-xs text-slate-500 truncate max-w-[200px]">
                          {getShareUrl(link)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleCopy(link)}
                        className="p-2 hover:bg-slate-600 rounded-lg transition-colors"
                        title="Copy link"
                      >
                        {copied === link.token ? (
                          <Check className="w-4 h-4 text-green-400" />
                        ) : (
                          <Copy className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                      <button
                        onClick={() => revokeShareLink(link.id)}
                        className="p-2 hover:bg-red-500/20 rounded-lg transition-colors"
                        title="Revoke link"
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {showCreate ? (
            <div className="space-y-4 p-4 bg-slate-700/50 border border-slate-700 rounded-xl">
              <h3 className="text-sm font-medium text-slate-300">Create New Link</h3>
              
              <div>
                <label className="block text-sm text-slate-400 mb-2">Permission</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPermission('view')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg font-medium transition-all ${
                      permission === 'view'
                        ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                        : 'bg-slate-700 text-slate-400 border border-slate-600 hover:border-slate-500'
                    }`}
                  >
                    <Globe className="w-4 h-4" />
                    View
                  </button>
                  <button
                    onClick={() => setPermission('edit')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg font-medium transition-all ${
                      permission === 'edit'
                        ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                        : 'bg-slate-700 text-slate-400 border border-slate-600 hover:border-slate-500'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    Edit
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm text-slate-400 mb-2">Expires</label>
                <select
                  value={expiresIn}
                  onChange={(e) => setExpiresIn(e.target.value as any)}
                  className="w-full px-4 py-2.5 bg-slate-700 border border-slate-600 rounded-xl text-slate-200 focus:border-primary outline-none"
                >
                  <option value="never">Never</option>
                  <option value="1h">In 1 hour</option>
                  <option value="24h">In 24 hours</option>
                  <option value="7d">In 7 days</option>
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setShowCreate(false)}
                  className="flex-1 py-2.5 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateLink}
                  className="flex-1 py-2.5 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 transition-colors"
                >
                  Create Link
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowCreate(true)}
              className="w-full flex items-center justify-center gap-2 py-3 border border-dashed border-slate-600 rounded-xl text-slate-400 hover:text-slate-200 hover:border-slate-500 transition-all"
            >
              <Link className="w-4 h-4" />
              Create Share Link
            </button>
          )}

          <div className="flex items-center gap-3 pt-4 border-t border-slate-700">
            <Mail className="w-5 h-5 text-slate-400" />
            <div className="flex-1">
              <p className="text-sm font-medium text-slate-300">Invite Team Members</p>
              <p className="text-xs text-slate-500">Send an email invitation to collaborate</p>
            </div>
            <button className="px-4 py-2 bg-slate-700 text-slate-200 rounded-lg text-sm font-medium hover:bg-slate-600 transition-colors">
              Invite
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
