import React, { useState } from 'react';
import { 
  User, 
  Mail, 
  Shield, 
  LogOut, 
  Settings, 
  CreditCard,
  Users,
  Key,
  Bell,
  ChevronRight,
  Check,
  Loader2
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useDataSourceStore } from '@/store/dataSourceStore';

interface ProfilePanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProfilePanel({ isOpen, onClose }: ProfilePanelProps) {
  const { user, updateProfile, logout } = useAuthStore();
  const { teams } = useAuthStore();
  const [activeSection, setActiveSection] = useState<string>('profile');

  if (!isOpen) return null;

  const handleLogout = () => {
    logout();
    onClose();
  };

  const sections = [
    { id: 'profile', label: 'Profile', icon: <User className="w-5 h-5" /> },
    { id: 'security', label: 'Security', icon: <Shield className="w-5 h-5" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-5 h-5" /> },
    { id: 'teams', label: 'Teams', icon: <Users className="w-5 h-5" />, badge: teams.length },
    { id: 'billing', label: 'Billing', icon: <CreditCard className="w-5 h-5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 flex">
      <div 
        className="flex-1 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />
      
      <div className="w-96 h-full bg-slate-800 border-l border-slate-700 flex flex-col animate-slide-in">
        <div className="p-4 border-b border-slate-700 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-200">Account</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 flex overflow-hidden">
          <div className="w-48 border-r border-slate-700 p-4 space-y-1">
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  activeSection === section.id
                    ? 'bg-primary/20 text-primary'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                }`}
              >
                {section.icon}
                {section.label}
                {section.badge !== undefined && section.badge > 0 && (
                  <span className="ml-auto px-2 py-0.5 bg-primary/20 text-primary text-xs rounded-full">
                    {section.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex-1 p-4 overflow-auto">
            {activeSection === 'profile' && (
              <ProfileSection user={user} onUpdate={updateProfile} />
            )}
            {activeSection === 'security' && (
              <SecuritySection />
            )}
            {activeSection === 'notifications' && (
              <NotificationsSection />
            )}
            {activeSection === 'teams' && (
              <TeamsSection />
            )}
            {activeSection === 'billing' && (
              <BillingSection />
            )}
            {activeSection === 'settings' && (
              <SettingsSection />
            )}
          </div>
        </div>

        <div className="p-4 border-t border-slate-700">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-xl font-medium transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}

function ProfileSection({ user, onUpdate }: { user: any; onUpdate: any }) {
  const [name, setName] = useState(user?.name || '');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    await new Promise(resolve => setTimeout(resolve, 500));
    onUpdate({ name });
    setIsSaving(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-medium text-slate-400 mb-4">Profile Information</h3>
        
        <div className="flex items-center gap-4 mb-6">
          <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center text-primary text-2xl font-bold">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div>
            <p className="font-medium text-slate-200">{user?.name}</p>
            <p className="text-sm text-slate-400 capitalize">{user?.role}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-xl text-slate-200 focus:border-primary outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Email</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full px-4 py-2.5 bg-slate-700/30 border border-slate-700 rounded-xl text-slate-400 cursor-not-allowed"
            />
          </div>

          <button
            onClick={handleSave}
            disabled={isSaving || name === user?.name}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}

function SecuritySection() {
  return (
    <div className="space-y-6">
      <h3 className="text-sm font-medium text-slate-400 mb-4">Security Settings</h3>
      
      <button className="w-full flex items-center justify-between p-4 bg-slate-700/50 border border-slate-700 rounded-xl hover:border-slate-600 transition-colors">
        <div className="flex items-center gap-3">
          <Key className="w-5 h-5 text-slate-400" />
          <div className="text-left">
            <p className="font-medium text-slate-200">Change Password</p>
            <p className="text-sm text-slate-400">Update your account password</p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-slate-500" />
      </button>

      <button className="w-full flex items-center justify-between p-4 bg-slate-700/50 border border-slate-700 rounded-xl hover:border-slate-600 transition-colors">
        <div className="flex items-center gap-3">
          <Shield className="w-5 h-5 text-slate-400" />
          <div className="text-left">
            <p className="font-medium text-slate-200">Two-Factor Authentication</p>
            <p className="text-sm text-slate-400">Add an extra layer of security</p>
          </div>
        </div>
        <span className="px-2 py-1 bg-slate-600 text-slate-300 text-xs rounded">Disabled</span>
      </button>
    </div>
  );
}

function NotificationsSection() {
  const [notifications, setNotifications] = useState({
    email: true,
    desktop: false,
    weekly: true,
  });

  return (
    <div className="space-y-6">
      <h3 className="text-sm font-medium text-slate-400 mb-4">Notification Preferences</h3>
      
      <div className="space-y-3">
        <label className="flex items-center justify-between p-4 bg-slate-700/50 border border-slate-700 rounded-xl cursor-pointer hover:border-slate-600 transition-colors">
          <div>
            <p className="font-medium text-slate-200">Email Notifications</p>
            <p className="text-sm text-slate-400">Receive updates via email</p>
          </div>
          <input
            type="checkbox"
            checked={notifications.email}
            onChange={(e) => setNotifications({ ...notifications, email: e.target.checked })}
            className="w-5 h-5 rounded border-slate-600 bg-slate-700 text-primary focus:ring-primary"
          />
        </label>

        <label className="flex items-center justify-between p-4 bg-slate-700/50 border border-slate-700 rounded-xl cursor-pointer hover:border-slate-600 transition-colors">
          <div>
            <p className="font-medium text-slate-200">Desktop Notifications</p>
            <p className="text-sm text-slate-400">Get notified in-app</p>
          </div>
          <input
            type="checkbox"
            checked={notifications.desktop}
            onChange={(e) => setNotifications({ ...notifications, desktop: e.target.checked })}
            className="w-5 h-5 rounded border-slate-600 bg-slate-700 text-primary focus:ring-primary"
          />
        </label>

        <label className="flex items-center justify-between p-4 bg-slate-700/50 border border-slate-700 rounded-xl cursor-pointer hover:border-slate-600 transition-colors">
          <div>
            <p className="font-medium text-slate-200">Weekly Digest</p>
            <p className="text-sm text-slate-400">Summary of your activity</p>
          </div>
          <input
            type="checkbox"
            checked={notifications.weekly}
            onChange={(e) => setNotifications({ ...notifications, weekly: e.target.checked })}
            className="w-5 h-5 rounded border-slate-600 bg-slate-700 text-primary focus:ring-primary"
          />
        </label>
      </div>
    </div>
  );
}

function TeamsSection() {
  const { teams } = useAuthStore();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-slate-400">Your Teams</h3>
        <button className="px-3 py-1.5 bg-primary text-white text-sm rounded-lg hover:bg-primary/90 transition-colors">
          Create Team
        </button>
      </div>

      {teams.length === 0 ? (
        <div className="text-center py-8 text-slate-400">
          <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No teams yet</p>
          <p className="text-sm mt-1">Create a team to collaborate with others</p>
        </div>
      ) : (
        <div className="space-y-3">
          {teams.map((team) => (
            <div
              key={team.id}
              className="flex items-center justify-between p-4 bg-slate-700/50 border border-slate-700 rounded-xl"
            >
              <div>
                <p className="font-medium text-slate-200">{team.name}</p>
                <p className="text-sm text-slate-400">{team.members.length} members</p>
              </div>
              <span className="px-2 py-1 bg-slate-600 text-slate-300 text-xs rounded capitalize">
                {team.members[0]?.role}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function BillingSection() {
  return (
    <div className="space-y-6">
      <h3 className="text-sm font-medium text-slate-400 mb-4">Billing & Plans</h3>
      
      <div className="p-4 bg-gradient-to-br from-primary/20 to-purple-500/20 border border-primary/30 rounded-xl">
        <div className="flex items-center justify-between mb-2">
          <span className="px-3 py-1 bg-primary text-white text-sm font-medium rounded-full">Pro</span>
          <span className="text-2xl font-bold text-slate-200">$29<span className="text-sm text-slate-400">/mo</span></span>
        </div>
        <p className="text-sm text-slate-400">Unlimited data sources, dashboards, and team collaboration</p>
      </div>

      <button className="w-full py-2.5 bg-slate-700 text-slate-200 rounded-xl font-medium hover:bg-slate-600 transition-colors">
        Manage Subscription
      </button>
    </div>
  );
}

function SettingsSection() {
  const { userPreferences, updatePreferences } = useDataSourceStore();

  return (
    <div className="space-y-6">
      <h3 className="text-sm font-medium text-slate-400 mb-4">Application Settings</h3>
      
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">Theme</label>
          <select
            value={userPreferences.theme}
            onChange={(e) => updatePreferences({ theme: e.target.value as 'light' | 'dark' | 'system' })}
            className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-xl text-slate-200 focus:border-primary outline-none"
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
            <option value="system">System</option>
          </select>
        </div>

        <label className="flex items-center justify-between p-4 bg-slate-700/50 border border-slate-700 rounded-xl cursor-pointer">
          <div>
            <p className="font-medium text-slate-200">Auto-refresh</p>
            <p className="text-sm text-slate-400">Automatically refresh data</p>
          </div>
          <input
            type="checkbox"
            checked={userPreferences.autoRefresh}
            onChange={(e) => updatePreferences({ autoRefresh: e.target.checked })}
            className="w-5 h-5 rounded border-slate-600 bg-slate-700 text-primary focus:ring-primary"
          />
        </label>
      </div>
    </div>
  );
}
