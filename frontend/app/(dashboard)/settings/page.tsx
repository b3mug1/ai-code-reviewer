"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Cpu, Sun, Moon, Monitor, RefreshCw } from "lucide-react";
import { settingsApi, aiApi } from "@/lib/api/ai";
import type { AIModel, UserSettings } from "@/types";
import toast from "react-hot-toast";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [models, setModels] = useState<AIModel[]>([]);
  const [defaultModel, setDefaultModel] = useState("");
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    const loadSettings = async () => {
      try {
        const s = await settingsApi.get();
        setDefaultModel(s.default_model || "");

        const status = await aiApi.getStatus();
        if (status.available) {
          setModels(status.models);
          if (!s.default_model) setDefaultModel(status.default_model);
        }
      } catch {
        toast.error("Failed to load settings");
      }
    };
    loadSettings();
  }, []);

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const status = await aiApi.getStatus();
      if (status.available) {
        setModels(status.models);
        setTestResult(`Connected. ${status.models.length} Token Harbor model(s) available.`);
        toast.success("Token Harbor connection successful");
      } else {
        setTestResult(status.error || "Token Harbor is unavailable.");
        toast.error("Token Harbor connection failed");
      }
    } catch {
      setTestResult("Failed to reach Token Harbor.");
      toast.error("Connection failed");
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await settingsApi.update({
        theme: (theme === "light" || theme === "dark" ? theme : "system") as UserSettings["theme"],
        default_model: defaultModel.trim() || undefined,
      });
      toast.success("Settings saved successfully!");
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Configure Token Harbor model preferences and theme
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Appearance */}
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-sm">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Sun className="w-4 h-4 text-primary" />
            Appearance & Theme
          </h3>
          <div className="grid grid-cols-3 gap-3">
            {[
              { value: "light", label: "Light", icon: Sun },
              { value: "dark", label: "Dark", icon: Moon },
              { value: "system", label: "System", icon: Monitor },
            ].map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setTheme(value)}
                className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${
                  mounted && theme === value
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border hover:border-primary/30 text-muted-foreground"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs font-semibold">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Token Harbor Configuration */}
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-sm">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Cpu className="w-4 h-4 text-primary" />
            Token Harbor AI
          </h3>

          <div>
            <p className="text-sm text-muted-foreground">
              API key is read by the backend from <code className="font-mono text-foreground">TOKENHARBOR_API_KEY</code>.
              Add it to the server environment or <code className="font-mono text-foreground">.env</code>; it is never sent to the browser.
            </p>
            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing}
                className="px-4 py-2.5 bg-secondary text-secondary-foreground text-xs font-semibold rounded-xl hover:bg-secondary/80 transition-all flex items-center gap-2"
              >
                {testing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : "Test Connection"}
              </button>
            </div>
            {testResult && (
              <p className="text-xs text-muted-foreground mt-2">{testResult}</p>
            )}
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1.5">
              Default Model
            </label>
            {models.length > 0 ? (
              <select
                value={defaultModel}
                onChange={(e) => setDefaultModel(e.target.value)}
                className="w-full px-4 py-2.5 bg-muted/30 border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all cursor-pointer"
              >
                <option value="">Select default model...</option>
                {models.map((m) => (
                  <option key={m.name} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={defaultModel}
                onChange={(e) => setDefaultModel(e.target.value)}
                placeholder="e.g. apex"
                className="w-full px-4 py-2.5 bg-muted/30 border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all font-mono"
              />
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3 bg-primary text-primary-foreground text-sm font-semibold rounded-xl hover:bg-primary/90 transition-all shadow-md shadow-primary/20 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </form>
    </div>
  );
}
