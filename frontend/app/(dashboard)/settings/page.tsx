"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Settings, Cpu, Sun, Moon, Monitor, RefreshCw, CheckCircle2 } from "lucide-react";
import { settingsApi, ollamaApi } from "@/lib/api/ollama";
import type { UserSettings, OllamaModel } from "@/types";
import toast from "react-hot-toast";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [models, setModels] = useState<OllamaModel[]>([]);
  const [ollamaUrl, setOllamaUrl] = useState("http://localhost:11434");
  const [defaultModel, setDefaultModel] = useState("");
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const s = await settingsApi.get();
        setSettings(s);
        setOllamaUrl(s.ollama_url);
        setDefaultModel(s.default_model || "");

        const status = await ollamaApi.getStatus(s.ollama_url);
        if (status.available) {
          setModels(status.models);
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
      const status = await ollamaApi.getStatus(ollamaUrl);
      if (status.available) {
        setModels(status.models);
        setTestResult(`Successfully connected! ${status.models.length} local model(s) available.`);
        toast.success("Ollama connection successful");
      } else {
        setTestResult("Ollama is not responding at this URL.");
        toast.error("Ollama connection failed");
      }
    } catch {
      setTestResult("Failed to reach Ollama host.");
      toast.error("Connection failed");
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await settingsApi.update({
        theme: theme as any,
        ollama_url: ollamaUrl.trim(),
        default_model: defaultModel.trim() || undefined,
      });
      setSettings(updated);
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
          Configure Ollama connection, theme, and default AI preferences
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
                  theme === value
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

        {/* Ollama Configuration */}
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-sm">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Cpu className="w-4 h-4 text-primary" />
            Ollama AI Engine
          </h3>

          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1.5">
              Ollama Base URL
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                required
                value={ollamaUrl}
                onChange={(e) => setOllamaUrl(e.target.value)}
                placeholder="http://localhost:11434"
                className="flex-1 px-4 py-2.5 bg-muted/30 border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all font-mono"
              />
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
                placeholder="e.g. qwen2.5:7b"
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
